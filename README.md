# Teknepazarı: 3B drone turlu tekne satış platformu (demo)

Astro + three.js. Tüm marka, bayi ve ilanlar kurgusaldır; formlar hiçbir yere veri göndermez.

```
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/
```

## Sayfalar
- `/` ana sayfa: tür sekmeli arama, kategoriler, öne çıkanlar, yeni ilanlar, bayiler
- `/tekneler` ilan listesi: tür, durum, boy, fiyat, yıl, marka, konum, kabin, yakıt, gövde, satıcı ve rozet filtreleri; sıralama, ızgara/liste, URL ile paylaşılabilir filtreler, kayıtlı aramalar
- `/tekne/<slug>` ilan detayı: galeri ve büyütme görünümü, teknik özellikler, kredi hesaplayıcı, bayi kartı, iletişim formu, benzer ilanlar
- `/tekne/<slug>/tur` kaydırmalı 3B drone turu (denizden tekneye, oradan salona)
- `/bayiler`, `/favoriler`, `/ilan-ver`

## İlan ekleme
1. `src/data/boats.ts` içine yeni bir kayıt ekleyin; `build` alanı 3B modelin nasıl üretileceğini belirler (tür, boy, güverte sayısı, renk, ışık).
2. `npm run dev` çalışırken `http://localhost:4321/dev/render` sayfasını açın ve "Seçileni üret" düğmesine basın. İlan fotoğrafları `public/boats/<slug>/` altına yazılır.

## Kod
- `src/scripts/boatgen.ts`: parametrik tekne üretici (motoryat, yelkenli, katamaran, gulet, sürat teknesi/RIB)
- `src/scripts/kit.ts`: ortak geometri, malzeme ve mobilya yardımcıları
- `src/scripts/world.ts`: deniz, gökyüzü ve ışık ön ayarları (gün batımı, gündüz, sabah)
- `src/scripts/flight.ts`, `experience.ts`: drone rotası ve tur deneyimi
- `src/scripts/render.ts`: ilan fotoğrafı üretimi (yalnızca geliştirme sırasında)

## Yönetim paneli (`/yonetim`)

Giriş: `/yonetim/giris` → demo hesabı alanları dolu gelir, doğrulama kodu **246810**.

| Sayfa | Ne yapar |
| --- | --- |
| Gösterge paneli | Özet göstergeler, görüntüleme grafiği, satış hunisi, yanıt bekleyen talepler, en çok ilgi görenler |
| Talepler | Sürükle-bırak satış panosu (Yeni → Görüşülüyor → Gösterim → Teklif → Kazanıldı/Kaybedildi), not, teklif, sorumlu atama |
| İlanlar | Arama, filtre, sıralama, toplu işlem (yayına al, satıldı, arşiv, öne çıkar), kopyala, CSV |
| İlan düzenle | Tüm alanlar, ilan kalitesi puanı, canlı 3B önizleme (gövde rengi, güverte, ışık); geliştirme sunucusunda fotoğrafları yeniden üretir |
| Onay kuyruğu | “İlan ver” başvuruları → onaylanınca taslak ilan |
| Bayiler | Bayi bazında portföy, talep ve komisyon |
| Ayarlar | Kur, komisyon, yanıt hedefi, kullanıcı rolleri, işlem kaydı, veri yedeği/sıfırlama |

Kısayollar: `Ctrl K` hızlı arama, `Ctrl S` ilanı kaydet.

**Demo nasıl bağlı:** Sitedeki formlar `localStorage` içindeki bir kuyruğa yazar (`src/scripts/inbox.ts`), panel açıldığında bunları talep/başvuru olarak alır. Panelde değiştirilen fiyat, durum (satıldı/taslak) ve kurlar aynı tarayıcıda sitede görünür. Tüm panel verisi `src/scripts/admin/store.ts` üzerinden geçer; canlıya geçerken yalnızca bu dosya bir API istemcisiyle değiştirilir.

**Canlıya geçerken (önerilen yapı):**
- Panel ayrı alt alan adında yayınlanır: `panel.teknepazari.com`; ana siteden link verilmez.
- Giriş sunucuda doğrulanır (HttpOnly oturum çerezi + 2FA, deneme sınırı); buradaki tarayıcı kontrolü yalnızca demodur.
- Roller sunucuda uygulanır (bayi yalnızca kendi ilanlarını görür), tüm işlemler kayıt altına alınır.
- `/dev/render` sayfası canlı derlemeden çıkarılır.
