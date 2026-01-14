chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCRAPE_TAB") {
        handleScrapeTab(request.url, sendResponse);
        return true; // Asenkron yanıt için true dön
    }
});

async function handleScrapeTab(url, sendResponse) {
    let tabId = null;
    try {
        // 1. Yeni sekme aç (Pinned ve Arka planda)
        const tab = await chrome.tabs.create({
            url: url,
            active: false,
            pinned: true
        });
        tabId = tab.id;

        // 2. Yüklenmesini bekle
        await new Promise((resolve) => {
            const listener = (tid, changeInfo) => {
                if (tid === tabId && changeInfo.status === 'complete') {
                    chrome.tabs.onUpdated.removeListener(listener);
                    resolve();
                }
            };
            chrome.tabs.onUpdated.addListener(listener);
            setTimeout(() => {
                chrome.tabs.onUpdated.removeListener(listener);
                resolve();
            }, 15000);
        });

        // 2.5 Ekstra Bekleme (SPA rendering için)
        await new Promise(r => setTimeout(r, 2000));

        // 3. Script Enjekte Et ve Çalıştır
        const results = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: scrapeImagesFromPage
        });

        if (results && results[0] && results[0].result) {
            sendResponse({ success: true, images: results[0].result });
        } else {
            sendResponse({ success: false, error: "No results from script" });
        }

    } catch (error) {
        console.error("Background Scrape Error:", error);
        sendResponse({ success: false, error: error.message });
    } finally {
        // 4. Temizlik: Sekmeyi kapat
        if (tabId) {
            chrome.tabs.remove(tabId);
        }
    }
}

// Bu fonksiyon hedef sekmenin içinde çalışır
async function scrapeImagesFromPage() {
    function isValidImage(src) {
        if (!src) return false;
        const lowerSrc = src.toLowerCase();
        const blacklist = ['avatar', 'logo', 'icon', 'banner', 'reklam', 'ads', 'social', 'button', 'prev', 'next', 'facebook', 'twitter', 'whatsapp', 'disqus', 'comment', 'gravatar', 'svg', 'pixel', 'tracker'];
        if (lowerSrc.startsWith('data:')) return false;
        if (blacklist.some(bad => lowerSrc.includes(bad))) return false;
        if (src.split('/').pop().length < 3) return false;
        return true;
    }

    function extractImagesAggressive(rawText) {
        let images = [];
        const uniqueImages = new Set();
        if (!rawText) return [];
        const cleanText = rawText.replace(/\\/g, '');
        const patterns = [
            /(?:src|data-src|data-lazy-src|href|content)=["']?([^"'\s>]+?\.(?:jpg|jpeg|png|webp)(?:\?[^"'\s]*)?)["'\s>]/gi,
            /(https?:\/\/[^"'\s<]+\.(?:jpg|jpeg|png|webp)(?:\?[^"'\s]*)?)/gi,
            /["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi
        ];
        patterns.forEach(p => {
            let match;
            while ((match = p.exec(cleanText)) !== null) {
                let src = match[1].trim();
                if (src.startsWith("'") || src.startsWith('"')) src = src.substring(1);
                if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                    if (src.startsWith('//')) src = 'https:' + src;
                    else if (src.startsWith('/')) src = window.location.origin + src;
                    else src = window.location.origin + '/' + src;
                }
                if (isValidImage(src)) uniqueImages.add(src);
            }
        });
        return Array.from(uniqueImages);
    }

    // BEKLEME VE POLLING MEKANİZMASI
    // Resimlerin yüklenmesi için 10 saniye boyunca dener
    const waitForImages = async () => {
        const maxAttempts = 20; // 20 * 500ms = 10 saniye
        let attempt = 0;

        while (attempt < maxAttempts) {
            // Scroll Trigger
            window.scrollTo(0, document.body.scrollHeight);
            await new Promise(r => setTimeout(r, 100)); // Scroll animasyonu için ufak bekleme
            window.scrollTo(0, 0); // Yukarı çık (bazı siteler yukarı scroll ister)

            // DOM Kontrolü
            const imgs = document.querySelectorAll('img');
            let validCount = 0;
            // Basit bir kontrol: 50 karakterden uzun src'si olan veya genişliği olan resim var mı?
            imgs.forEach(img => {
                if (img.naturalWidth > 100 || (img.src && img.src.length > 50)) validCount++;
            });

            // Script Kontrolü
            const scriptImages = extractImagesAggressive(document.body.innerHTML);

            // Eğer en az 3 anlamlı resim bulduysak tamamdır
            if (validCount > 3 || scriptImages.length > 3) {
                return true;
            }

            await new Promise(r => setTimeout(r, 500));
            attempt++;
        }
        return false;
    };

    // Beklemeyi başlat
    await waitForImages();

    // DOM'dan çek (Son kez)
    const uniqueImages = new Set();
    document.querySelectorAll('img, source').forEach(el => {
        let src = el.getAttribute('src') || el.getAttribute('data-src') || el.getAttribute('data-lazy-src') || el.getAttribute('data-original') || el.srcset;
        if (src && src.includes(' ')) src = src.split(' ')[0];
        if (src && isValidImage(src)) uniqueImages.add(src);
    });

    // Scriptlerden çek (Son kez)
    const scriptImages = extractImagesAggressive(document.body.innerHTML);
    scriptImages.forEach(u => uniqueImages.add(u));

    return Array.from(uniqueImages);
}
