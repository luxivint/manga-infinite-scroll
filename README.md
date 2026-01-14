# 📚 Manga Infinite Scroll - Chrome Extension

[🇹🇷 Türkçe README için tıklayın](./README.tr.md)

A powerful Chrome extension that enables infinite scrolling for manga reading websites. Automatically loads the next chapter as you scroll, providing a seamless reading experience.

## ✨ Features

### 🔄 Automatic Infinite Scroll
- Detects when you reach the bottom of the page
- Automatically fetches and appends the next chapter
- Works on multiple manga sites with smart content detection

### 🎯 Semi-Automatic Fallback
- When auto-load fails on protected sites, shows a "Load Next Chapter" button
- One-click loading with background tab scraping
- Bypasses Cloudflare and WAF protections

### 🚀 Bulk Load (+10 Chapters)
- Open 10 consecutive chapters in new tabs with one click
- Smart URL parsing works across different manga sites
- Perfect for binge reading sessions

### 🛡️ Multi-Layer Protection Bypass
1. **Standard Fetch**: Fast HTML extraction with aggressive regex
2. **Background Tab Scraper**: Opens real browser tabs to bypass anti-bot measures
3. **Smart Image Detection**: Filters out ads, icons, and thumbnails

## 📦 Installation

### From Source
1. Clone this repository:
```bash
git clone https://github.com/luxivint/lazyloadfucker.git
cd lazyloadfucker
```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (top right)

4. Click "Load unpacked" and select the `antilazyload` folder

5. The extension icon will appear in your toolbar!

## 🎮 Usage

### Enable/Disable Infinite Scroll
- Click the extension icon
- Toggle the "Active" checkbox
- Status will update immediately

### Bulk Load
1. Navigate to any manga chapter (e.g., `site.com/manga/chapter-42`)
2. Click the extension icon
3. Click "📚 +10 Bölüm Yükle" button
4. 10 new tabs will open with chapters 43-52

### Supported URL Formats
The extension intelligently parses various URL patterns:
- `mangaruhu.com/manga/name/bolum-153/`
- `merlintoon.com/seri/name/bolum-295/`
- `anysite.com/manga/name/chapter-42/`
- `site.com/read/ch-100/`

## 🌐 Compatibility

Works on most manga reading websites including:
- ✅ MangaRuhu
- ✅ MerlinToon
- ✅ MangaWT
- ✅ And many more!

## 🔧 Technical Details

### Architecture
- **Manifest V3** for modern Chrome compatibility
- **Background Service Worker** for tab management
- **Content Script** with hybrid loading strategies
- **Aggressive Regex Parser** for JSON-encoded image URLs

### Smart Features
- **Duplicate Prevention**: Tracks loaded chapters
- **Dynamic Container Detection**: Finds the right place to inject content
- **Multi-Language Navigation**: Detects "next" buttons in multiple languages
- **Rate Limiting**: Prevents server overload during bulk operations

## 📝 License

MIT License - Feel free to use and modify!

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest new features
- Submit pull requests

## ⭐ Show Your Support

If you find this extension useful, please give it a star on GitHub!

---

**Note**: This extension is for personal use. Please respect the terms of service of manga websites you visit.
