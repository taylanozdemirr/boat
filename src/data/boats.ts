/*
 * Demo listings. Every brand, dealer and boat here is fictional.
 * `build` describes how the 3D model is generated (see src/scripts/boatgen.ts).
 */

export type BoatType = 'motoryat' | 'yelkenli' | 'katamaran' | 'gulet' | 'surat';
export type Badge = 'featured' | 'new' | 'priceDrop' | 'inStock';
export type Light = 'golden' | 'day' | 'morning';

export type BuildSpec = {
  kind: BoatType;
  L: number;
  decks?: number; // motor yachts: 1 sports cruiser, 2 flybridge, 3 superyacht
  power?: boolean; // catamaran without rig
  rib?: boolean; // speed: inflatable collar
  ttop?: boolean; // speed: hardtop over the console
  hull?: number; // hull colour
  accent?: number;
  wood?: 'walnut' | 'oak';
  light?: Light;
};

export type Boat = {
  slug: string;
  make: string;
  model: string;
  year: number;
  type: BoatType;
  category: string;
  condition: 'yeni' | 'ikinci-el';
  length: number;
  beam: number;
  draft: number;
  displacement: number; // tonnes
  price: number | null; // EUR; null = ask
  oldPrice?: number;
  vatIncluded: boolean;
  city: string;
  country: string;
  fuel: 'Dizel' | 'Benzin' | 'Elektrik' | 'Hibrit';
  hullType: string;
  hullMaterial: 'GRP' | 'Kompozit' | 'Ahşap' | 'Alüminyum' | 'Çelik';
  engine: { make: string; count: number; hp: number; hours: number };
  maxSpeed: number;
  cruiseSpeed: number;
  fuelCap: number;
  waterCap: number;
  cabins: number;
  berths: number;
  heads: number;
  guests: number;
  dealer: string;
  badges: Badge[];
  listed: string; // ISO date
  description: string;
  features: string[];
  build: BuildSpec;
};

export type Dealer = {
  id: string;
  name: string;
  city: string;
  phone: string;
  since: number;
  sold: number;
  about: string;
};

export const dealers: Dealer[] = [
  { id: 'novamar', name: 'Novamar Yachts', city: 'Bodrum', phone: '+90 252 000 00 10', since: 2004, sold: 214, about: 'Süper yat satışı, yeni inşa projeleri ve marina yönetimi.' },
  { id: 'mavirota', name: 'Mavi Rota Yatçılık', city: 'Göcek', phone: '+90 252 000 00 20', since: 2011, sold: 132, about: 'Katamaran ve flybridge yatlarda ikinci el uzmanı.' },
  { id: 'poyraz', name: 'Poyraz Marine', city: 'İstanbul', phone: '+90 216 000 00 30', since: 1998, sold: 380, about: 'Tuzla tersane bölgesinde sürat ve günlük tekneler.' },
  { id: 'karayel', name: 'Karayel Sailing', city: 'Marmaris', phone: '+90 252 000 00 40', since: 2009, sold: 167, about: 'Yelkenli teknelerde satış, ekspertiz ve teslim seyri.' },
  { id: 'anadolu', name: 'Anadolu Gulet Atölyesi', city: 'Bodrum', phone: '+90 252 000 00 50', since: 1987, sold: 96, about: 'Geleneksel ahşap gulet inşası ve restorasyonu.' },
];

export const typeLabels: Record<BoatType, string> = {
  motoryat: 'Motoryat',
  yelkenli: 'Yelkenli',
  katamaran: 'Katamaran',
  gulet: 'Gulet',
  surat: 'Sürat teknesi',
};

export const typeGroups: { id: string; label: string; types: BoatType[] }[] = [
  { id: 'motorlu', label: 'Motorlu tekneler', types: ['motoryat', 'surat'] },
  { id: 'yelkenli', label: 'Yelkenli tekneler', types: ['yelkenli', 'katamaran', 'gulet'] },
];

export const badgeLabels: Record<Badge, string> = {
  featured: 'Öne çıkan',
  new: 'Yeni ilan',
  priceDrop: 'Fiyat düştü',
  inStock: 'Stokta',
};

const F = {
  yacht: ['Gyro stabilizatör', 'Klima (tüm kabinler)', '2 × jeneratör', 'Su yapıcı', 'Bow & stern thruster', 'Joystick manevra', 'Sualtı aydınlatması', 'Hidrolik yüzme platformu', 'Tender garajı', 'Uydu TV / Wi-Fi'],
  sail: ['Furling ana yelken', 'Elektrikli vinçler', 'Bow thruster', 'Otopilot', 'Güneş panelleri', 'Bimini & sprayhood', 'Teak kokpit', 'Plotter & AIS'],
  cat: ['Flybridge salonu', 'Güneş panelleri', 'Su yapıcı', 'Lityum batarya bankı', 'Elektrikli tuvaletler', 'Kokpit buzdolabı', 'Trambolin'],
  gulet: ['Ahşap maun gövde', 'Kabin içi banyolar', 'Klima', 'Jeneratör', 'Su yapıcı', 'Geniş kıç güverte salonu', 'Bimini tente', 'Su oyuncakları paketi'],
  speed: ['Hardtop', 'Pruva güneşlenme minderi', 'Buzdolabı', 'Kokpit duşu', 'JL Audio ses sistemi', 'Plotter', 'Kayak direği'],
};

export const boats: Boat[] = [
  {
    slug: 'novamar-meltem-42', make: 'Novamar', model: 'Meltem 42', year: 2023, type: 'motoryat', category: 'Süper yat',
    condition: 'ikinci-el', length: 42, beam: 8.4, draft: 2.1, displacement: 238, price: 14900000, vatIncluded: false,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Dizel', hullType: 'Yarı deplasman', hullMaterial: 'Kompozit',
    engine: { make: 'İkiz dizel', count: 2, hp: 2600, hours: 640 }, maxSpeed: 24, cruiseSpeed: 18, fuelCap: 42000, waterCap: 6500,
    cabins: 5, berths: 12, heads: 6, guests: 12, dealer: 'novamar', badges: ['featured', 'inStock'], listed: '2026-11-28',
    description: 'Üç güverteli, gün batımında demirli dururken bile hareket hissi veren bir süper yat. Jakuzili flybridge, 48 m² ana salon ve tam boy cam kıç kapıları. Tek sahipli, mürettebat yönetiminde, tüm bakımları yetkili serviste yapılmış.',
    features: F.yacht, build: { kind: 'motoryat', L: 42, decks: 3, light: 'golden' },
  },
  {
    slug: 'lodos-28-flybridge', make: 'Lodos Yachts', model: '28 Flybridge', year: 2021, type: 'motoryat', category: 'Flybridge yat',
    condition: 'ikinci-el', length: 28, beam: 6.4, draft: 1.8, displacement: 92, price: 5200000, vatIncluded: false,
    city: 'Göcek', country: 'Türkiye', fuel: 'Dizel', hullType: 'Planing', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 1900, hours: 820 }, maxSpeed: 30, cruiseSpeed: 24, fuelCap: 9500, waterCap: 1600,
    cabins: 4, berths: 8, heads: 4, guests: 8, dealer: 'mavirota', badges: ['featured'], listed: '2026-11-12',
    description: 'Ege rotalarına göre donatılmış, iki güverteli hızlı bir flybridge yat. Geniş flybridge, ana güvertede armatör süiti ve tam donanımlı mutfak.',
    features: F.yacht.slice(0, 8), build: { kind: 'motoryat', L: 28, decks: 3, hull: 0x2b3a4c, light: 'day' },
  },
  {
    slug: 'novamar-62-fly', make: 'Novamar', model: '62 Fly', year: 2022, type: 'motoryat', category: 'Flybridge yat',
    condition: 'ikinci-el', length: 19, beam: 5.0, draft: 1.5, displacement: 34, price: 1650000, oldPrice: 1790000, vatIncluded: false,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Dizel', hullType: 'Planing', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 1000, hours: 305 }, maxSpeed: 31, cruiseSpeed: 25, fuelCap: 3600, waterCap: 800,
    cabins: 3, berths: 6, heads: 3, guests: 12, dealer: 'novamar', badges: ['priceDrop', 'inStock'], listed: '2026-10-30',
    description: 'Mükemmel durumda, düşük motor saatli 62 feet flybridge. Gyro stabilizatör, joystick manevra ve flybridge’de barbekü dahil.',
    features: F.yacht.slice(0, 7), build: { kind: 'motoryat', L: 19, decks: 2, hull: 0x8d969e, light: 'day' },
  },
  {
    slug: 'poyraz-s48-coupe', make: 'Poyraz Marine', model: 'S48 Coupé', year: 2020, type: 'motoryat', category: 'Sport cruiser',
    condition: 'ikinci-el', length: 14.6, beam: 4.3, draft: 1.2, displacement: 15, price: 620000, vatIncluded: true,
    city: 'İstanbul', country: 'Türkiye', fuel: 'Dizel', hullType: 'Derin V', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 600, hours: 410 }, maxSpeed: 36, cruiseSpeed: 28, fuelCap: 1400, waterCap: 400,
    cabins: 2, berths: 4, heads: 1, guests: 10, dealer: 'poyraz', badges: [], listed: '2026-09-18',
    description: 'Boğaz’da ve Marmara’da günlük kullanıma ideal, açılır tavanlı spor cruiser. Sahibinden, garaj bakımlı.',
    features: ['Açılır tavan', 'Joystick manevra', 'Kokpit mutfağı', 'Teak platform', 'Bow thruster', 'Klima'], build: { kind: 'motoryat', L: 14.6, decks: 1, light: 'morning' },
  },
  {
    slug: 'imbat-24', make: 'Imbat Yachts', model: '24 Explorer', year: 2019, type: 'motoryat', category: 'Motoryat',
    condition: 'ikinci-el', length: 24, beam: 5.8, draft: 1.7, displacement: 68, price: 2900000, oldPrice: 3250000, vatIncluded: false,
    city: 'Marmaris', country: 'Türkiye', fuel: 'Dizel', hullType: 'Yarı deplasman', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 1400, hours: 1150 }, maxSpeed: 26, cruiseSpeed: 20, fuelCap: 7200, waterCap: 1200,
    cabins: 4, berths: 8, heads: 4, guests: 10, dealer: 'karayel', badges: ['priceDrop'], listed: '2026-08-02',
    description: 'Uzun menzilli, kışlık bakımı yeni tamamlanmış bir explorer motoryat. Kış boyunca kapalı alanda korundu.',
    features: F.yacht.slice(2, 10), build: { kind: 'motoryat', L: 24, decks: 2, hull: 0x1d2c3d, light: 'golden' },
  },
  {
    slug: 'mistral-72', make: 'Lodos Yachts', model: 'Mistral 72', year: 2026, type: 'motoryat', category: 'Flybridge yat',
    condition: 'yeni', length: 22, beam: 5.5, draft: 1.6, displacement: 48, price: 3450000, vatIncluded: false,
    city: 'İstanbul', country: 'Türkiye', fuel: 'Hibrit', hullType: 'Planing', hullMaterial: 'Kompozit',
    engine: { make: 'Hibrit tahrik', count: 2, hp: 1200, hours: 0 }, maxSpeed: 29, cruiseSpeed: 22, fuelCap: 5200, waterCap: 1000,
    cabins: 4, berths: 8, heads: 3, guests: 14, dealer: 'poyraz', badges: ['new', 'inStock'], listed: '2026-12-05',
    description: 'Tersaneden sıfır, hibrit tahrikli yeni nesil flybridge. Sessiz elektrikli seyir modu ve tam boy pencereli ana salon.',
    features: ['Hibrit tahrik', ...F.yacht.slice(0, 6)], build: { kind: 'motoryat', L: 22, decks: 2, light: 'day' },
  },
  {
    slug: 'karayel-45', make: 'Karayel', model: '45', year: 2021, type: 'yelkenli', category: 'Seyir yelkenlisi',
    condition: 'ikinci-el', length: 13.7, beam: 4.3, draft: 2.2, displacement: 11, price: 389000, vatIncluded: true,
    city: 'Marmaris', country: 'Türkiye', fuel: 'Dizel', hullType: 'Tek gövde', hullMaterial: 'GRP',
    engine: { make: 'Dizel', count: 1, hp: 60, hours: 720 }, maxSpeed: 9, cruiseSpeed: 7, fuelCap: 240, waterCap: 530,
    cabins: 3, berths: 6, heads: 2, guests: 8, dealer: 'karayel', badges: ['featured'], listed: '2026-11-20',
    description: 'Aile seyri için ideal, deck salonlu 45 feet yelkenli. Yeni yelkenler (2025), ikiz dümen ve geniş kokpit.',
    features: F.sail, build: { kind: 'yelkenli', L: 13.7, light: 'golden' },
  },
  {
    slug: 'karayel-52', make: 'Karayel', model: '52 Deck Saloon', year: 2026, type: 'yelkenli', category: 'Seyir yelkenlisi',
    condition: 'yeni', length: 15.8, beam: 4.8, draft: 2.4, displacement: 16, price: 690000, vatIncluded: false,
    city: 'Göcek', country: 'Türkiye', fuel: 'Dizel', hullType: 'Tek gövde', hullMaterial: 'Kompozit',
    engine: { make: 'Dizel', count: 1, hp: 80, hours: 0 }, maxSpeed: 10, cruiseSpeed: 8, fuelCap: 400, waterCap: 700,
    cabins: 4, berths: 8, heads: 3, guests: 10, dealer: 'karayel', badges: ['new'], listed: '2026-12-01',
    description: 'Deck salon mimarisiyle içeride bile denizi gören, yeni seri 52 feet yelkenli. 2026 Boot Düsseldorf tanıtım teknesi.',
    features: F.sail, build: { kind: 'yelkenli', L: 15.8, hull: 0x23384f, light: 'day' },
  },
  {
    slug: 'ruzgar-38', make: 'Rüzgar', model: '38', year: 2012, type: 'yelkenli', category: 'Seyir yelkenlisi',
    condition: 'ikinci-el', length: 11.6, beam: 3.9, draft: 1.9, displacement: 7.4, price: 129000, vatIncluded: true,
    city: 'Fethiye', country: 'Türkiye', fuel: 'Dizel', hullType: 'Tek gövde', hullMaterial: 'GRP',
    engine: { make: 'Dizel', count: 1, hp: 40, hours: 2100 }, maxSpeed: 8, cruiseSpeed: 6.5, fuelCap: 130, waterCap: 330,
    cabins: 3, berths: 6, heads: 1, guests: 8, dealer: 'mavirota', badges: [], listed: '2026-07-14',
    description: 'Uygun fiyatlı, bakımlı, kendi başına seyre hazır 38 feet yelkenli. Yeni antifouling ve servisli motor.',
    features: F.sail.slice(0, 5), build: { kind: 'yelkenli', L: 11.6, hull: 0xefe9df, light: 'morning' },
  },
  {
    slug: 'ege-cruiser-60', make: 'Ege Cruiser', model: '60', year: 2018, type: 'yelkenli', category: 'Performans yelkenlisi',
    condition: 'ikinci-el', length: 18.3, beam: 5.1, draft: 2.9, displacement: 24, price: 1100000, vatIncluded: false,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Dizel', hullType: 'Tek gövde', hullMaterial: 'Kompozit',
    engine: { make: 'Dizel', count: 1, hp: 150, hours: 1340 }, maxSpeed: 12, cruiseSpeed: 9, fuelCap: 600, waterCap: 900,
    cabins: 4, berths: 9, heads: 4, guests: 10, dealer: 'novamar', badges: ['inStock'], listed: '2026-10-08',
    description: 'Hem hızlı hem konforlu bir blue-water yelkenli. Okyanus geçişleri için donatıldı, iki kez Atlantik geçti.',
    features: F.sail, build: { kind: 'yelkenli', L: 18.3, hull: 0x9aa3ab, light: 'golden' },
  },
  {
    slug: 'mavi-cat-42', make: 'Mavi Cat', model: '42', year: 2022, type: 'katamaran', category: 'Yelkenli katamaran',
    condition: 'ikinci-el', length: 12.8, beam: 7.0, draft: 1.3, displacement: 12, price: 545000, vatIncluded: true,
    city: 'Göcek', country: 'Türkiye', fuel: 'Dizel', hullType: 'Katamaran', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 50, hours: 890 }, maxSpeed: 10, cruiseSpeed: 8, fuelCap: 400, waterCap: 700,
    cabins: 4, berths: 10, heads: 4, guests: 12, dealer: 'mavirota', badges: ['featured'], listed: '2026-11-25',
    description: 'Charter geçmişi olmayan, sahibinin kullandığı 42 feet katamaran. Flybridge dümen, geniş kokpit salonu.',
    features: F.cat, build: { kind: 'katamaran', L: 12.8, light: 'day' },
  },
  {
    slug: 'mavi-cat-50', make: 'Mavi Cat', model: '50', year: 2025, type: 'katamaran', category: 'Yelkenli katamaran',
    condition: 'yeni', length: 15.2, beam: 8.2, draft: 1.5, displacement: 19, price: 1240000, vatIncluded: false,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Dizel', hullType: 'Katamaran', hullMaterial: 'Kompozit',
    engine: { make: 'İkiz dizel', count: 2, hp: 80, hours: 40 }, maxSpeed: 11, cruiseSpeed: 9, fuelCap: 700, waterCap: 1000,
    cabins: 5, berths: 12, heads: 5, guests: 12, dealer: 'mavirota', badges: ['new', 'inStock'], listed: '2026-11-30',
    description: 'Neredeyse sıfır, 50 feet lüks katamaran. Panoramik salon, 4 kabin + mürettebat kabini.',
    features: F.cat, build: { kind: 'katamaran', L: 15.2, light: 'golden' },
  },
  {
    slug: 'ada-powercat-44', make: 'Ada Marine', model: 'Power Cat 44', year: 2023, type: 'katamaran', category: 'Motorlu katamaran',
    condition: 'ikinci-el', length: 13.4, beam: 6.6, draft: 1.1, displacement: 14, price: 760000, vatIncluded: false,
    city: 'Antalya', country: 'Türkiye', fuel: 'Dizel', hullType: 'Katamaran', hullMaterial: 'GRP',
    engine: { make: 'İkiz dizel', count: 2, hp: 440, hours: 260 }, maxSpeed: 22, cruiseSpeed: 16, fuelCap: 1800, waterCap: 600,
    cabins: 3, berths: 6, heads: 3, guests: 12, dealer: 'novamar', badges: [], listed: '2026-09-27',
    description: 'Yakıt verimli, geniş yaşam alanlı motorlu katamaran. Flybridge’de dış mutfak ve güneşlenme alanı.',
    features: F.cat.slice(0, 6), build: { kind: 'katamaran', L: 13.4, power: true, light: 'morning' },
  },
  {
    slug: 'bodrum-gulet-30', make: 'Anadolu Gulet', model: 'Bodrum 30', year: 2015, type: 'gulet', category: 'Gulet',
    condition: 'ikinci-el', length: 30, beam: 7.6, draft: 2.6, displacement: 150, price: 2400000, vatIncluded: false,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Dizel', hullType: 'Deplasman', hullMaterial: 'Ahşap',
    engine: { make: 'Dizel', count: 1, hp: 540, hours: 6200 }, maxSpeed: 11, cruiseSpeed: 9, fuelCap: 8000, waterCap: 6000,
    cabins: 6, berths: 12, heads: 6, guests: 12, dealer: 'anadolu', badges: ['featured', 'inStock'], listed: '2026-11-15',
    description: 'Bodrum ustalarının elinden çıkmış, maun gövdeli klasik gulet. 6 kabin, geniş kıç güverte salonu, mavi tur için hazır.',
    features: F.gulet, build: { kind: 'gulet', L: 30, light: 'golden' },
  },
  {
    slug: 'kalyon-26', make: 'Anadolu Gulet', model: 'Kalyon 26', year: 2009, type: 'gulet', category: 'Gulet',
    condition: 'ikinci-el', length: 26, beam: 6.8, draft: 2.3, displacement: 110, price: 1350000, oldPrice: 1480000, vatIncluded: true,
    city: 'Fethiye', country: 'Türkiye', fuel: 'Dizel', hullType: 'Deplasman', hullMaterial: 'Ahşap',
    engine: { make: 'Dizel', count: 1, hp: 420, hours: 9100 }, maxSpeed: 10, cruiseSpeed: 8, fuelCap: 5000, waterCap: 4000,
    cabins: 5, berths: 10, heads: 5, guests: 10, dealer: 'anadolu', badges: ['priceDrop'], listed: '2026-06-21',
    description: '2023’te kapsamlı restorasyon görmüş, ticari çalışma ruhsatlı gulet. Sezon rezervasyonlarıyla devredilebilir.',
    features: F.gulet.slice(0, 6), build: { kind: 'gulet', L: 26, hull: 0xf1ede6, light: 'day' },
  },
  {
    slug: 'gocek-34', make: 'Anadolu Gulet', model: 'Göcek 34', year: 2019, type: 'gulet', category: 'Lüks gulet',
    condition: 'ikinci-el', length: 34, beam: 8.2, draft: 3.0, displacement: 210, price: 4800000, vatIncluded: false,
    city: 'Göcek', country: 'Türkiye', fuel: 'Dizel', hullType: 'Deplasman', hullMaterial: 'Ahşap',
    engine: { make: 'İkiz dizel', count: 2, hp: 900, hours: 3800 }, maxSpeed: 12, cruiseSpeed: 10, fuelCap: 12000, waterCap: 8000,
    cabins: 7, berths: 14, heads: 7, guests: 14, dealer: 'anadolu', badges: [], listed: '2026-10-19',
    description: 'Lüks charter pazarına göre inşa edilmiş 34 metre gulet. Klimalı salon, jakuzi ve tam donanımlı su oyuncakları.',
    features: ['Jakuzi', ...F.gulet], build: { kind: 'gulet', L: 34, light: 'morning' },
  },
  {
    slug: 'firtina-32', make: 'Fırtına', model: '32 T-Top', year: 2023, type: 'surat', category: 'Center console',
    condition: 'ikinci-el', length: 9.8, beam: 3.2, draft: 0.7, displacement: 4.2, price: 189000, vatIncluded: true,
    city: 'İstanbul', country: 'Türkiye', fuel: 'Benzin', hullType: 'Derin V', hullMaterial: 'GRP',
    engine: { make: 'Dıştan takma', count: 2, hp: 350, hours: 180 }, maxSpeed: 52, cruiseSpeed: 34, fuelCap: 760, waterCap: 80,
    cabins: 0, berths: 2, heads: 1, guests: 12, dealer: 'poyraz', badges: ['inStock'], listed: '2026-11-08',
    description: 'İkiz 350 hp dıştan takmalı, T-top’lu center console. Balık ve günlük kullanım için eksiksiz donanım.',
    features: F.speed, build: { kind: 'surat', L: 9.8, ttop: true, light: 'day' },
  },
  {
    slug: 'dalga-26-rib', make: 'Dalga', model: '26 RIB', year: 2024, type: 'surat', category: 'RIB',
    condition: 'yeni', length: 7.9, beam: 2.9, draft: 0.5, displacement: 1.6, price: 94000, vatIncluded: true,
    city: 'Bodrum', country: 'Türkiye', fuel: 'Benzin', hullType: 'RIB', hullMaterial: 'GRP',
    engine: { make: 'Dıştan takma', count: 1, hp: 300, hours: 12 }, maxSpeed: 48, cruiseSpeed: 30, fuelCap: 320, waterCap: 0,
    cabins: 0, berths: 0, heads: 0, guests: 14, dealer: 'novamar', badges: ['new'], listed: '2026-11-02',
    description: 'Yat tenderı ya da hızlı plaj teknesi olarak kullanılabilen, Hypalon tüplü 26 feet RIB.',
    features: F.speed.slice(1, 5), build: { kind: 'surat', L: 7.9, rib: true, light: 'golden' },
  },
  {
    slug: 'kuzey-38-day', make: 'Kuzey', model: '38 Day', year: 2021, type: 'surat', category: 'Günlük tekne',
    condition: 'ikinci-el', length: 11.6, beam: 3.5, draft: 0.9, displacement: 7.5, price: 265000, vatIncluded: true,
    city: 'Antalya', country: 'Türkiye', fuel: 'Benzin', hullType: 'Derin V', hullMaterial: 'Kompozit',
    engine: { make: 'Dıştan takma', count: 3, hp: 300, hours: 340 }, maxSpeed: 55, cruiseSpeed: 38, fuelCap: 1100, waterCap: 120,
    cabins: 1, berths: 2, heads: 1, guests: 14, dealer: 'poyraz', badges: ['featured'], listed: '2026-10-25',
    description: 'Üçlü dıştan takmalı, lüks bir günlük tekne. Geniş pruva salonu, kokpit mutfağı ve kabinde çift kişilik yatak.',
    features: F.speed, build: { kind: 'surat', L: 11.6, ttop: true, hull: 0x26313c, light: 'morning' },
  },
];

export const dealerById = (id: string) => dealers.find((d) => d.id === id)!;
export const boatBySlug = (slug: string) => boats.find((b) => b.slug === slug);
export const boatTitle = (b: Boat) => `${b.year} ${b.make} ${b.model}`;

export function formatPrice(eur: number | null, currency: 'EUR' | 'USD' | 'TRY' = 'EUR') {
  if (eur == null) return 'Fiyat sorunuz';
  const rate = { EUR: 1, USD: 1.08, TRY: 47.5 }[currency];
  const sym = { EUR: '€', USD: '$', TRY: '₺' }[currency];
  return `${sym} ${Math.round(eur * rate).toLocaleString('tr-TR')}`;
}

export const imagesFor = (b: Boat) => [1, 2, 3, 4, 5, 6].map((i) => `/boats/${b.slug}/${i}.jpg`);

const NAMES = ['MELTEM', 'LODOS', 'POYRAZ', 'İMBAT', 'MİSTRAL', 'KARAYEL', 'RÜZGAR', 'YAKAMOZ', 'MAVİ', 'DERİN', 'ADA', 'BODRUM', 'KALYON', 'GÖCEK', 'FIRTINA', 'DALGA', 'KUZEY', 'SİRENA'];
/** The name painted on the transom. */
export const hullName = (b: Boat) => NAMES[Math.max(0, boats.findIndex((x) => x.slug === b.slug)) % NAMES.length];
