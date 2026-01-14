document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggle');
  const status = document.getElementById('status');

  // Ayarı yükle
  chrome.storage.local.get(['infiniteScrollEnabled'], (result) => {
    if (result.infiniteScrollEnabled === undefined) {
      toggle.checked = true; // Varsayılan açık
      chrome.storage.local.set({ infiniteScrollEnabled: true });
    } else {
      toggle.checked = result.infiniteScrollEnabled;
    }
  });

  // Ayarı kaydet
  toggle.addEventListener('change', () => {
    const isEnabled = toggle.checked;
    chrome.storage.local.set({ infiniteScrollEnabled: isEnabled });
    status.textContent = isEnabled ? "Mod: AÇIK" : "Mod: KAPALI";
  });

  // Bulk Load (+10 Sekme Aç)
  const bulkLoadBtn = document.getElementById('bulkLoad');
  bulkLoadBtn.addEventListener('click', async () => {
    bulkLoadBtn.disabled = true;
    bulkLoadBtn.textContent = '⏳ Açılıyor...';
    status.textContent = 'Sekmeler açılıyor...';

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentUrl = tab.url;

    // URL'den bölüm numarasını bul
    const chapterMatch = currentUrl.match(/(?:bolum|chapter|ch)-?(\d+)/i);

    if (!chapterMatch) {
      status.textContent = '❌ Bölüm numarası bulunamadı';
      bulkLoadBtn.disabled = false;
      bulkLoadBtn.textContent = '📚 +10 Bölüm Yükle';
      return;
    }

    const currentChapter = parseInt(chapterMatch[1]);
    const baseUrl = currentUrl.substring(0, chapterMatch.index);
    const afterChapter = currentUrl.substring(chapterMatch.index + chapterMatch[0].length);

    // 10 tane sekme aç
    for (let i = 1; i <= 10; i++) {
      const nextChapterNum = currentChapter + i;
      const nextUrl = baseUrl + chapterMatch[0].replace(/\d+/, nextChapterNum) + afterChapter;

      chrome.tabs.create({ url: nextUrl, active: false });
      await new Promise(r => setTimeout(r, 100)); // Küçük gecikme
    }

    status.textContent = '✅ 10 sekme açıldı!';
    bulkLoadBtn.disabled = false;
    bulkLoadBtn.textContent = '📚 +10 Bölüm Yükle';
  });
});
