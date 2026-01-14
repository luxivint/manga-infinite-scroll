// Yüklenen bölümleri takip etmek için
let loadedChapters = new Set();
loadedChapters.add(window.location.href);

let isLoading = false;
let isEnabled = true;
let currentNextChapterUrl = null; // Manuel yükleme için

// Bulk Load Mesajı Dinle
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'BULK_LOAD') {
        handleBulkLoad(request.count).then(result => {
            sendResponse(result);
        });
        return true; // Async response
    }
});

async function handleBulkLoad(count) {
    console.log(`AntiLazyLoad: Bulk load başlatılıyor (${count} bölüm)`);

    // Mevcut URL'den bölüm numarasını bul
    const currentUrl = window.location.href;
    const chapterMatch = currentUrl.match(/(?:bolum|chapter|ch)-?(\d+)/i);

    if (!chapterMatch) {
        console.error("AntiLazyLoad: Bölüm numarası bulunamadı");
        return { success: false, loaded: 0 };
    }

    const currentChapter = parseInt(chapterMatch[1]);
    const baseUrl = currentUrl.substring(0, chapterMatch.index);
    const afterChapter = currentUrl.substring(chapterMatch.index + chapterMatch[0].length);

    let loaded = 0;

    for (let i = 1; i <= count; i++) {
        const nextChapterNum = currentChapter + i;
        const nextUrl = baseUrl + chapterMatch[0].replace(/\d+/, nextChapterNum) + afterChapter;

        if (loadedChapters.has(nextUrl)) {
            console.log(`AntiLazyLoad: Bölüm ${nextChapterNum} zaten yüklü, atlanıyor`);
            continue;
        }

        console.log(`AntiLazyLoad: Yükleniyor: Bölüm ${nextChapterNum}`);
        loadedChapters.add(nextUrl);

        try {
            const response = await fetch(nextUrl);
            if (!response.ok) throw new Error("Fetch hatası");

            const text = await response.text();
            let images = extractImagesAggressive(text);

            if (images.length >= 3) {
                appendChapter(images, nextUrl);
                loaded++;
                await new Promise(r => setTimeout(r, 500)); // Rate limiting
            } else {
                console.log(`AntiLazyLoad: Bölüm ${nextChapterNum} için yetersiz resim, background tab deneniyor...`);
                const bgResult = await loadViaBackgroundTabSync(nextUrl);
                if (bgResult && bgResult.length > 0) {
                    appendChapter(bgResult, nextUrl);
                    loaded++;
                }
                await new Promise(r => setTimeout(r, 1000));
            }
        } catch (err) {
            console.error(`AntiLazyLoad: Bölüm ${nextChapterNum} yüklenemedi:`, err);
        }
    }

    return { success: loaded > 0, loaded: loaded };
}

async function loadViaBackgroundTabSync(url) {
    return new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: "SCRAPE_TAB", url: url }, (response) => {
            if (chrome.runtime.lastError || !response || !response.success) {
                resolve(null);
                return;
            }
            resolve(response.images || null);
        });
    });
}

// İlk yüklemede ayarı kontrol et
chrome.storage.local.get(['infiniteScrollEnabled'], (result) => {
    if (result.infiniteScrollEnabled !== undefined) {
        isEnabled = result.infiniteScrollEnabled;
    }
    if (isEnabled) {
        initInfiniteScroll();
    }
});

// Ayar değişikliklerini dinle
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (changes.infiniteScrollEnabled) {
        isEnabled = changes.infiniteScrollEnabled.newValue;
        if (isEnabled) {
            if (!isEnabled) window.removeEventListener('scroll', debouncedHandleScroll);
            else initInfiniteScroll();
        }
    }
});

let debouncedHandleScroll;

function initInfiniteScroll() {
    debouncedHandleScroll = debounce(handleScroll, 200);
    window.addEventListener('scroll', debouncedHandleScroll);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function handleScroll() {
    if (!isEnabled || isLoading) return;

    const scrollPosition = window.innerHeight + window.scrollY;
    const pageHeight = document.documentElement.scrollHeight;

    if (pageHeight - scrollPosition < 2000) {
        loadNextChapter();
    }
}

async function loadNextChapter() {
    isLoading = true;

    const nextChapterLink = findNextChapterLink();

    if (!nextChapterLink || loadedChapters.has(nextChapterLink)) {
        if (!nextChapterLink) console.log("AntiLazyLoad: Sonraki bölüm linki bulunamadı.");
        else console.log("AntiLazyLoad: Bu bölüm zaten yüklendi:", nextChapterLink);
        isLoading = false;
        return;
    }

    currentNextChapterUrl = nextChapterLink;
    showLoadingIndicator(nextChapterLink);

    try {
        console.log(`AntiLazyLoad: Fetch (Standart) deneniyor: ${nextChapterLink}`);
        loadedChapters.add(nextChapterLink);

        const response = await fetch(nextChapterLink);
        if (!response.ok) throw new Error("Ağ yanıtı hatalı veya engellendi.");

        const text = await response.text();
        let images = extractImagesAggressive(text);

        if (images.length >= 3) {
            console.log(`AntiLazyLoad: Fetch başarılı. ${images.length} resim bulundu.`);
            appendChapter(images, nextChapterLink);
            const parser = new DOMParser();
            const doc = parser.parseFromString(text, 'text/html');
            updateNextChapterLink(doc);
            removeLoadingIndicator();
            setTimeout(() => { isLoading = false; }, 1000);
        } else {
            console.log(`AntiLazyLoad: Yetersiz resim (${images.length}). Manuel buton gösteriliyor...`);
            showManualLoadButton(nextChapterLink);
            isLoading = false;
        }

    } catch (err) {
        console.error("AntiLazyLoad: Fetch hatası:", err);
        console.log("AntiLazyLoad: Manuel yükleme butonuna geçiliyor...");
        showManualLoadButton(nextChapterLink);
        isLoading = false;
    }
}

function showManualLoadButton(url) {
    removeLoadingIndicator();

    const container = getTargetContainer();

    // Varolan butonu kaldır
    const oldBtn = document.getElementById('manual-load-btn');
    if (oldBtn) oldBtn.remove();

    const button = document.createElement('button');
    button.id = 'manual-load-btn';
    button.textContent = '📖 Sonraki Bölümü Yükle (Tıkla)';
    button.style.cssText = `
        display: block;
        margin: 30px auto;
        padding: 15px 30px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        transition: all 0.3s ease;
    `;

    button.onmouseover = () => {
        button.style.transform = 'scale(1.05)';
        button.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
    };

    button.onmouseout = () => {
        button.style.transform = 'scale(1)';
        button.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
    };

    button.onclick = async () => {
        button.disabled = true;
        button.textContent = '⏳ Yükleniyor...';
        button.style.opacity = '0.7';

        await loadViaBackgroundTab(url);

        button.remove();
    };

    container.appendChild(button);
}

async function loadViaBackgroundTab(url) {
    console.log("AntiLazyLoad: Background Scraper başlatılıyor...");

    return new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: "SCRAPE_TAB", url: url }, (response) => {
            if (chrome.runtime.lastError) {
                console.error("AntiLazyLoad: Background iletişim hatası:", chrome.runtime.lastError);
                alert("Yükleme başarısız oldu. Lütfen sayfayı yenileyin veya sonraki bölüme manuel gidin.");
                resolve();
                return;
            }

            if (response && response.success && response.images && response.images.length > 0) {
                console.log(`AntiLazyLoad: Background Scraper Başarılı! ${response.images.length} resim geldi.`);
                appendChapter(response.images, url);

                fetch(url).then(res => res.text()).then(txt => {
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(txt, 'text/html');
                    updateNextChapterLink(doc);
                }).catch(() => { });

            } else {
                console.error("AntiLazyLoad: Background Scraper başarısız.", response ? response.error : "");
                alert("Resimler yüklenemedi. Bu site çok güçlü korumaya sahip. Manuel olarak sonraki bölüme gidin.");
            }

            resolve();
        });
    });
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
            let src = match[1];
            src = src.trim();

            if (src.startsWith("'") || src.startsWith('"')) src = src.substring(1);

            if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                if (src.startsWith('//')) {
                    src = 'https:' + src;
                } else if (src.startsWith('/')) {
                    src = window.location.origin + src;
                } else {
                    src = window.location.origin + '/' + src;
                }
            }

            if (isValidImage(src)) {
                uniqueImages.add(src);
            }
        }
    });

    return Array.from(uniqueImages);
}

function isValidImage(src) {
    if (!src) return false;
    const lowerSrc = src.toLowerCase();

    const blacklist = [
        'avatar', 'logo', 'icon', 'banner', 'reklam', 'ads', 'social', 'button', 'prev', 'next',
        'facebook', 'twitter', 'whatsapp', 'disqus', 'comment', 'badge', 'author', 'cloud', 'cover',
        'loading', 'spinner', 'loader', 'pixel', 'blank', 'thumb', 'gravatar', 'svg', 'tracking'
    ];

    if (lowerSrc.startsWith('data:')) return false;
    if (blacklist.some(bad => lowerSrc.includes(bad))) return false;
    if (src.split('/').pop().length < 3) return false;

    return true;
}

function findNextChapterLink() {
    const allLinks = document.querySelectorAll('a');
    let nextBtn = null;

    const keywords = ['sonraki', 'next', 'next chapter', 'sonraki bölüm', 'ileri', 'siguiente', 'proximo'];
    const avoid = ['önceki', 'prev', 'previous', 'first', 'last'];

    for (let link of allLinks) {
        const text = link.textContent.trim().toLowerCase();

        if (keywords.some(k => text.includes(k)) && !avoid.some(a => text.includes(a))) {
            if (isValidLink(link)) {
                nextBtn = link;
                break;
            }
        }
    }

    if (!nextBtn) {
        const selectorBtns = document.querySelectorAll(
            'a.next-post, a.next, a.next_page, a.btn-next, a.next-chapter, ' +
            'a[rel="next"], .nav-next a, .next_page, .big-next-btn'
        );
        for (let btn of selectorBtns) {
            if (isValidLink(btn)) {
                nextBtn = btn;
                break;
            }
        }
    }

    return nextBtn ? nextBtn.href : null;
}

function isValidLink(link) {
    return link.href &&
        link.href !== window.location.href &&
        !link.href.includes('javascript') &&
        !link.href.includes('#') &&
        !loadedChapters.has(link.href);
}

function updateNextChapterLink(nextDoc) {
    const newNextLink = findNextChapterLinkInDoc(nextDoc);

    if (newNextLink) {
        const allLinks = document.querySelectorAll('a');
        const keywords = ['sonraki', 'next', 'next chapter'];

        for (let link of allLinks) {
            const text = link.textContent.trim().toLowerCase();
            if (keywords.some(k => text.includes(k)) && !text.includes('önceki')) {
                link.href = newNextLink;
            }
        }

        const selectorBtns = document.querySelectorAll(
            'a.next-post, a.next, a.next_page, a.btn-next, a[rel="next"], .nav-next a'
        );
        selectorBtns.forEach(btn => btn.href = newNextLink);

        console.log("AntiLazyLoad: Navigasyon güncellendi ->", newNextLink);
    }
}

function findNextChapterLinkInDoc(doc) {
    const allLinks = doc.querySelectorAll('a');
    const keywords = ['sonraki', 'next', 'next chapter', 'ileri'];

    for (let link of allLinks) {
        const text = link.textContent.trim().toLowerCase();
        if (keywords.some(k => text.includes(k)) && !text.includes('önceki')) {
            if (link.href && !link.href.includes('javascript')) return link.href;
        }
    }
    const btn = doc.querySelector('a.next-post, a.next, a[rel="next"], .nav-next a');
    return btn ? btn.href : null;
}

function getTargetContainer() {
    const selectors = [
        '.reading-content', '#reader-area', '.reader-area',
        '.manga-container', '#manga-container', '.page-break',
        '.entry-content', '.vung-doc', '.read-container',
        '#images', '.images', '#content img'
    ];

    for (let sel of selectors) {
        const el = document.querySelector(sel);
        if (el && el.querySelectorAll('img').length > 0) return el;
    }

    let bestCandidate = document.body;
    let maxImages = 0;

    const divs = document.querySelectorAll('div, section, article, main');
    divs.forEach(div => {
        const imgs = div.querySelectorAll('img');
        let validCount = 0;
        imgs.forEach(img => {
            if (img.naturalWidth > 300) validCount++;
        });

        if (validCount > maxImages) {
            maxImages = validCount;
            bestCandidate = div;
        }
    });

    if (maxImages > 2) return bestCandidate;
    return document.body;
}

function showLoadingIndicator(url) {
    const div = document.createElement('div');
    div.className = 'loading-indicator';
    div.id = 'manga-infinite-loader';
    div.style.padding = '20px';
    div.style.textAlign = 'center';
    div.style.backgroundColor = '#333';
    div.style.color = '#fff';
    div.style.margin = '10px 0';
    div.style.width = '100%';
    div.style.zIndex = '9999';
    div.textContent = 'Sonraki Bölüm Yükleniyor...';

    const container = getTargetContainer();
    container.appendChild(div);
}

function removeLoadingIndicator() {
    const loader = document.getElementById('manga-infinite-loader');
    if (loader) loader.remove();
}

function appendChapter(imageUrls, chapterUrl) {
    removeLoadingIndicator();

    const container = getTargetContainer();

    const divider = document.createElement('div');
    divider.className = 'chapter-divider';
    divider.id = 'chapter-' + chapterUrl;
    divider.style.textAlign = 'center';
    divider.style.padding = '20px';
    divider.style.backgroundColor = '#1a1a1a';
    divider.style.color = '#fff';
    divider.style.fontWeight = 'bold';
    divider.style.fontSize = '1.2em';
    divider.style.marginTop = '30px';
    divider.style.marginBottom = '30px';
    divider.style.borderRadius = '5px';

    const chapterName = chapterUrl.split('/').filter(Boolean).pop() || "Yeni Bölüm";
    divider.textContent = `Bölüm: ${chapterName.replace(/-/g, ' ')}`;

    container.appendChild(divider);

    imageUrls.forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.className = 'infinite-scroll-image';

        img.style.display = 'none';

        img.onload = function () {
            if (this.naturalWidth < 300) {
                this.remove();
                return;
            }
            this.style.display = 'block';
            this.style.margin = '0 auto';
            this.style.maxWidth = '100%';
            this.style.height = 'auto';
        };

        img.onerror = function () {
            this.remove();
        };

        img.loading = 'eager';
        container.appendChild(img);
    });
}
