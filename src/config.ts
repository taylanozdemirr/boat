/*
 * Every piece of copy lives here, so the demo can be re-branded for a
 * different boat company by editing this one file.
 */

export const brand = {
  name: 'NOVAMAR',
  suffix: 'Yachts',
  model: 'Meltem 42',
  hullName: 'MELTEM',
  homePort: 'Bodrum',
  phone: '+90 252 000 00 00',
  email: 'satis@novamar.example',
  address: 'Neyzen Tevfik Cad. Marina, Bodrum / Muğla',
};

export type Chapter = {
  nav: string;
  eyebrow: string;
  title: string;
  text: string;
  align: 'left' | 'right' | 'center';
  stats?: [string, string][];
};

/* One chapter per drone keyframe (see src/scripts/flight.ts). */
export const chapters: Chapter[] = [
  {
    nav: 'Başlangıç',
    eyebrow: `${brand.name} · ${brand.model}`,
    title: 'Denizin üstünde<br/><em>bir başyapıt.</em>',
    text: 'Kaydırın. Drone kalkıyor. Tekneyi ilk kez görüyormuş gibi keşfedin.',
    align: 'center',
  },
  {
    nav: 'Yaklaşma',
    eyebrow: '01 · Ege, 37° Kuzey',
    title: 'Ufukta <em>42 metre</em> zarafet.',
    text: 'Bodrum açıklarında, gün batımına demirlemiş bir süper yat. Her çizgisi rüzgârla, her detayı ustalıkla şekillendi.',
    align: 'left',
  },
  {
    nav: 'Gövde',
    eyebrow: '02 · Gövde',
    title: 'Suyu yaran <em>çizgiler.</em>',
    text: 'Derin V gövde, kompozit üst yapı ve el işi cila. Açık denizde bile sessiz, dengeli ve kararlı.',
    align: 'right',
    stats: [['42 m', 'Tam boy'], ['8,2 m', 'Genişlik'], ['2,1 m', 'Su çekimi']],
  },
  {
    nav: 'Performans',
    eyebrow: '03 · Performans',
    title: 'Gücünü <em>sessizce</em> taşır.',
    text: 'İkiz dizel motor, dinamik stabilizatörler ve titreşim yalıtımlı makine dairesi. Uzun rotalar için tasarlandı.',
    align: 'left',
    stats: [['24 kn', 'Azami hız'], ['3.800 nm', 'Menzil'], ['2×2.600', 'Beygir gücü']],
  },
  {
    nav: 'Flybridge',
    eyebrow: '04 · Flybridge',
    title: 'Gökyüzüne <em>açılan</em> güverte.',
    text: 'Jakuzi, güneşlenme minderleri, açık hava salonu ve ikinci kumanda istasyonu. 140 m² açık yaşam alanı, 360° manzara.',
    align: 'right',
  },
  {
    nav: 'Kıç Güverte',
    eyebrow: '05 · Karşılama',
    title: 'Denizden <em>eve</em> geçiş.',
    text: 'Hidrolik yüzme platformu, aydınlatmalı teak basamaklar ve gölgeli dinlenme alanı. Misafirleriniz denizden doğrudan salona adım atar.',
    align: 'left',
  },
  {
    nav: 'Giriş',
    eyebrow: '06 · İçeri giriyoruz',
    title: 'Kapılar <em>açılıyor.</em>',
    text: 'Tam boy cam sürgü kapılar, dış güverte ile salonu tek bir mekâna dönüştürür.',
    align: 'right',
  },
  {
    nav: 'Ana Salon',
    eyebrow: '07 · Ana salon',
    title: 'Ceviz, mermer, <em>deri.</em>',
    text: 'İtalyan mermeri, el yapımı ceviz paneller ve özel dikim deri döşeme. 48 m²lik salonda her malzeme tek tek seçildi.',
    align: 'left',
    stats: [['48 m²', 'Salon'], ['2,6 m', 'Tavan'], ['12', 'Misafir']],
  },
  {
    nav: 'Manzara',
    eyebrow: '08 · Panorama',
    title: 'Manzara <em>duvarınız</em> olsun.',
    text: 'Yerden tavana camlar gün batımını salonun bir parçası yapar. Aşağı kaydırın: teknik detaylar ve özel gösterim.',
    align: 'right',
  },
];

export const headlineSpecs: [string, string, string][] = [
  ['42', 'm', 'Tam boy'],
  ['24', 'kn', 'Azami hız'],
  ['5', '', 'Kabin'],
  ['3.800', 'nm', 'Menzil'],
];

export const specTable: [string, string][] = [
  ['Tam boy', '42,0 m'],
  ['Genişlik', '8,2 m'],
  ['Su çekimi', '2,1 m'],
  ['Deplasman', '238 t'],
  ['Motorlar', '2 × 2.600 hp dizel'],
  ['Azami / seyir hızı', '24 / 18 knot'],
  ['Menzil', '3.800 nm @ 11 knot'],
  ['Yakıt / tatlı su', '42.000 L / 6.500 L'],
  ['Konaklama', '5 kabin · 12 misafir'],
  ['Mürettebat', '7 kişi'],
  ['Gövde', 'GRP, kompozit üst yapı'],
  ['Stabilizatör', 'Sıfır hız jiroskopik'],
];

export const features = [
  {
    k: '01',
    title: 'Drone ile sanal tur',
    text: 'Showroom ziyaretinden önce, müşteri tekneyi tarayıcıdan dakikalar içinde baştan sona gezer.',
  },
  {
    k: '02',
    title: 'Kişiye özel konfigürasyon',
    text: 'Ahşap, taş, döşeme ve aydınlatma seçenekleri tasarım ekibimizle birlikte, sizin zevkinize göre belirlenir.',
  },
  {
    k: '03',
    title: 'Teslimat ve servis',
    text: 'Bodrum, Göcek ve Marmaris’te 7/24 teknik destek, kışlama ve mürettebat yönetimi.',
  },
];
