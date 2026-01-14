# 📚 Manga Infinite Scroll - Chrome Eklentisi

[🇬🇧 Click for English README](./README.md)

Manga okuma sitelerinde sonsuz kaydırma özelliği sağlayan güçlü bir Chrome eklentisi. Scroll ederken otomatik olarak bir sonraki bölümü yükler ve kesintisiz okuma deneyimi sunar.

## ✨ Özellikler

### 🔄 Otomatik Sonsuz Kaydırma
- Sayfanın altına geldiğinizi algılar
- Otomatik olarak bir sonraki bölümü getirir ve ekler
- Akıllı içerik algılama ile birçok manga sitesinde çalışır

### 🎯 Yarı-Otomatik Yedek Sistem
- Korumalı sitelerde otomatik yükleme başarısız olunca "Sonraki Bölümü Yükle" butonu gösterir
- Tek tıkla arka plan sekmesi ile yükleme
- Cloudflare ve WAF korumalarını aşar

### 🚀 Toplu Yükleme (+10 Bölüm)
- Tek tıkla ardışık 10 bölümü yeni sekmelerde aç
- Akıllı URL ayrıştırma farklı manga sitelerinde çalışır
- Maraton okuma seansları için mükemmel

### 🛡️ Çok Katmanlı Koruma Aşma
1. **Standart Fetch**: Agresif regex ile hızlı HTML çıkarma
2. **Arka Plan Sekme Tarayıcı**: Anti-bot önlemlerini aşmak için gerçek tarayıcı sekmeleri açar
3. **Akıllı Resim Algılama**: Reklamları, ikonları ve küçük resimleri filtreler

## 📦 Kurulum

### Kaynak Koddan
1. Bu repoyu klonlayın:
```bash
git clone https://github.com/luxivint/lazyloadfucker.git
cd lazyloadfucker
```

2. Chrome'u açın ve `chrome://extensions/` adresine gidin

3. Sağ üstten "Geliştirici modu"nu açın

4. "Paketlenmemiş öğe yükle"ye tıklayın ve `antilazyload` klasörünü seçin

5. Eklenti simgesi araç çubuğunuzda görünecek!

## 🎮 Kullanım

### Sonsuz Kaydırmayı Açma/Kapatma
- Eklenti simgesine tıklayın
- "Aktif" kutucuğunu işaretleyin/kaldırın
- Durum anında güncellenecek

### Toplu Yükleme
1. Herhangi bir manga bölümüne gidin (örn: `site.com/manga/bolum-42`)
2. Eklenti simgesine tıklayın
3. "📚 +10 Bölüm Yükle" butonuna basın
4. 43-52 arasındaki bölümlerle 10 yeni sekme açılacak

### Desteklenen URL Formatları
Eklenti farklı URL desenlerini akıllıca ayrıştırır:
- `mangaruhu.com/manga/isim/bolum-153/`
- `merlintoon.com/seri/isim/bolum-295/`
- `site.com/manga/isim/chapter-42/`
- `site.com/oku/ch-100/`

## 🌐 Uyumluluk

Çoğu manga okuma sitesinde çalışır:
- ✅ MangaRuhu
- ✅ MerlinToon
- ✅ MangaWT
- ✅ Ve daha fazlası!

## 🔧 Teknik Detaylar

### Mimari
- Modern Chrome uyumluluğu için **Manifest V3**
- Sekme yönetimi için **Background Service Worker**
- Hibrit yükleme stratejileri ile **Content Script**
- JSON-kodlu resim URL'leri için **Agresif Regex Ayrıştırıcı**

### Akıllı Özellikler
- **Tekrar Önleme**: Yüklenen bölümleri takip eder
- **Dinamik Container Algılama**: İçeriği eklemek için doğru yeri bulur
- **Çok Dilli Navigasyon**: Birden fazla dilde "sonraki" butonlarını algılar
- **Hız Sınırlama**: Toplu işlemler sırasında sunucu yükünü önler

## 📝 Lisans

MIT Lisansı - Kullanmak ve değiştirmek serbesttir!

## 🤝 Katkıda Bulunma

Katkılarınızı bekliyoruz! Şunları yapabilirsiniz:
- Hata bildirimi
- Yeni özellik önerisi
- Pull request gönderimi

## ⭐ Destek Olun

Bu eklentiyi faydalı bulduysanız, lütfen GitHub'da yıldız verin!

---

**Not**: Bu eklenti kişisel kullanım içindir. Lütfen ziyaret ettiğiniz manga sitelerinin kullanım şartlarına saygı gösterin.
