# AGENTS.md — grid-webp-slicer

## 1. IDE & Kota Kuralları
- Sadece kullanıcı mesajında açıkça belirtilen dosyaları oku ve düzenle; tüm repoyu tarama.
- Gereksiz açıklama veya özet yazmadan doğrudan kodu uygula.
- Kullanıcı onaylamadan otomatik build, paket kurulumu veya test komutu çalıştırma.
- Dış CDN veya harici npm paketi ekleme; proje saf tarayıcı (offline ES Modules) olarak çalışır.
- Her dosyayı küçük ve tek sorumluluklu tut; mantığı tek dosyada toplama.
- Tüm yanıtlar, özetler ve kod içi açıklamalar Türkçe olmalıdır.

## 2. Proje Haritası
- `index.html` : Arayüz iskeleti (inline JS içermez).
- `css/style.css` : Koyu/sade tema ve responsive yerleşim.
- `src/main.js` : Uygulama giriş noktası ve modül bağlantıları.
- `src/state.js` : Merkezi uygulama durumu (görsel, satır/sütun, eşik, kalite).
- `src/core/grid-slicer.js` : NxN ızgara hesaplama ve Canvas hücre kırpma.
- `src/core/bg-cleaner.js` : Arka plan şeffaflaştırma ve gölge/leke temizleme.
- `src/core/zip-writer.js` : Sıfır bağımlılıklı yerel ZIP paketleyici.
- `src/ui/controls.js` : Dosya yükleme ve ayar sürgüsü olayları.
- `src/ui/preview.js` : Canlı ızgara çizgisi ve kesilmiş WebP önizlemesi.
- `src/i18n.js` : EN/TR çoklu dil sözlüğü, dil algılama ve DOM çeviri yardımcıları.

## 3. Yapılanlar ve İlerleme Kaydı
- [x] Repo oluşturuldu ve modüler mimari (Saf Tarayıcı / ES Modules) belirlendi.
- [x] Faz 1: `index.html`, `css/style.css`, `src/state.js` iskeleti.
- [x] Faz 2: `src/core/grid-slicer.js` ve `src/core/bg-cleaner.js`.
- [x] Faz 3: `src/core/zip-writer.js`, `src/ui/` ve `src/main.js` bağlantısı.
- [x] Faz 4 öncesi: Çoklu dil (EN/TR i18n) desteği arayüz kesinleştikten sonra eklenecek.
- [x] Faz 4: GitHub Pages canlı demo, `README.md` ve GIF.
- [x] Görev 1 tamamlandı: `index.html`, `css/style.css` ve `src/state.js` oluşturuldu.
- [x] Görev 2: `src/core/grid-slicer.js` (NxN ızgara hesaplama ve Canvas hücre kırpma) tamamlandı.
- [x] Görev 3: `src/core/bg-cleaner.js` (köşe tabanlı arka plan tespiti, BFS flood-fill, kenar yumuşatma ve otomatik kırpma) tamamlandı.
- [x] Görev 4: `src/core/zip-writer.js` (sıfır bağımlılıklı ZIP STORE yazıcı, CRC-32, UTF-8 ve indirme yardımcıları) tamamlandı.
- [x] Görev 5: `src/ui/preview.js` (ızgara kaplama önizlemesi ve kesilmiş hücre kartları) tamamlandı.
- [x] Görev 6: src/ui/controls.js (dosya yükleme, sürükle-bırak ve ayar kontrolleri) tamamlandı.
- [x] Görev 7: src/main.js (tüm modüllerin uçtan uca bağlantısı ve WebP/ZIP indirme akışı) tamamlandı.
- [x] Görev 8: src/i18n.js (EN/TR sözlük ve çeviri altyapısı) ile index.html/css dil seçici hazırlığı tamamlandı.
- [x] Görev 9: controls.js, preview.js ve main.js dinamik EN/TR çeviri bağlantısı ve dil seçici işlevselliği tamamlandı.
- [x] Görev 10A: Dış kırpma payı, hücre içi tıraşlama ve hücre hariç tutma çekirdeği (state.js, grid-slicer.js, preview.js) tamamlandı.
- [x] Görev 10B: Kırpma/kenar payı arayüz kontrolleri, hariç tutulan kart stilleri ve EN/TR çeviri anahtarları (index.html, css/style.css, src/i18n.js) tamamlandı.
- [x] Görev 10C: Kırpma/kenar payı sürgüleri, hücre hariç tutma ve filtrelenmiş ZIP bağlantısı (controls.js, preview.js, main.js) tamamlandı.
- [x] Görev 11: README.md ve MIT LICENSE dosyaları oluşturuldu.
