document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggle');
  const status = document.getElementById('status');
  const loadedCount = document.getElementById('loadedCount');

  // Ayarı yükle
  chrome.storage.local.get(['infiniteScrollEnabled'], (result) => {
    if (result.infiniteScrollEnabled === undefined) {
      toggle.checked = true;
      chrome.storage.local.set({ infiniteScrollEnabled: true });
    } else {
      toggle.checked = result.infiniteScrollEnabled;
    }
    updateStatus(toggle.checked);
  });

  // Ayarı kaydet
  toggle.addEventListener('change', () => {
    const isEnabled = toggle.checked;
    chrome.storage.local.set({ infiniteScrollEnabled: isEnabled });
    updateStatus(isEnabled);
  });

  function updateStatus(isEnabled) {
    status.textContent = isEnabled ? "Auto-scroll active ✨" : "Auto-scroll disabled";
  }

  // Bulk Load (+10 Sekme Aç)
  const bulkLoadBtn = document.getElementById('bulkLoad');
  bulkLoadBtn.addEventListener('click', async () => {
    bulkLoadBtn.disabled = true;
    bulkLoadBtn.innerHTML = '<span style="position: relative; z-index: 1;">⏳ Opening tabs...</span>';
    status.textContent = 'Opening chapters...';

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentUrl = tab.url;

    const chapterMatch = currentUrl.match(/(?:bolum|chapter|ch)-?(\d+)/i);

    if (!chapterMatch) {
      status.textContent = '❌ Chapter number not found';
      bulkLoadBtn.disabled = false;
      bulkLoadBtn.innerHTML = '<span style="position: relative; z-index: 1;">Load +10 Chapters</span>';
      return;
    }

    const currentChapter = parseInt(chapterMatch[1]);
    const baseUrl = currentUrl.substring(0, chapterMatch.index);
    const afterChapter = currentUrl.substring(chapterMatch.index + chapterMatch[0].length);

    let opened = 0;
    for (let i = 1; i <= 10; i++) {
      const nextChapterNum = currentChapter + i;
      const nextUrl = baseUrl + chapterMatch[0].replace(/\d+/, nextChapterNum) + afterChapter;

      chrome.tabs.create({ url: nextUrl, active: false });
      opened++;
      loadedCount.textContent = opened;
      await new Promise(r => setTimeout(r, 100));
    }

    status.textContent = `✅ ${opened} tabs opened!`;
    bulkLoadBtn.disabled = false;
    bulkLoadBtn.innerHTML = '<span style="position: relative; z-index: 1;">Load +10 Chapters</span>';

    setTimeout(() => {
      loadedCount.textContent = '0';
      status.textContent = 'Ready to read';
    }, 3000);
  });
});
