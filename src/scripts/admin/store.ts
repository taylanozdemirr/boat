/*
 * Admin panel data store (demo).
 * The whole panel state lives in localStorage under `tp-admin`; it is seeded
 * from src/data/boats.ts on first visit. In production every function here
 * becomes an API call; the pages only talk to this module.
 */
import { boats as baseBoats, dealers as baseDealers, type Boat, type Dealer } from '../../data/boats';
import { takeInbox } from '../inbox';

export type Status = 'yayinda' | 'taslak' | 'satildi' | 'arsiv';
export type Stage = 'yeni' | 'gorusme' | 'gosterim' | 'teklif' | 'kazanildi' | 'kaybedildi';
export type Source = 'ilan' | 'tur' | 'telefon' | 'fuar' | 'referans';

export type ABoat = Boat & { status: Status; views: number; tours: number; tourDone: number; updated: string };
export type Note = { at: string; who: string; text: string };
export type Lead = {
  id: string; at: string; name: string; email?: string; phone?: string; boat: string; source: Source;
  subject?: string; msg?: string; date?: string; stage: Stage; owner: string; notes: Note[]; offer?: number;
};
export type Sub = {
  id: string; at: string; type: string; make: string; year?: number; length?: number; price?: number;
  city?: string; name: string; phone?: string; msg?: string; status: 'bekliyor' | 'onaylandi' | 'reddedildi'; boat?: string;
};
export type User = { id: string; name: string; email: string; role: 'Yönetici' | 'Editör' | 'Satış' | 'Bayi'; dealer?: string; last: string; twofa: boolean };
export type Log = { at: string; who: string; text: string; href?: string };
export type Settings = { siteName: string; rates: { USD: number; TRY: number }; commission: number; autoTour: boolean; moderation: boolean; leadSla: number };
export type State = {
  v: 2; boats: ABoat[]; dealers: Dealer[]; leads: Lead[]; subs: Sub[]; users: User[]; log: Log[];
  traffic: { d: string; views: number; tours: number }[]; settings: Settings;
};

export const statusLabels: Record<Status, string> = { yayinda: 'Yayında', taslak: 'Taslak', satildi: 'Satıldı', arsiv: 'Arşiv' };
export const stageLabels: Record<Stage, string> = { yeni: 'Yeni', gorusme: 'Görüşülüyor', gosterim: 'Gösterim', teklif: 'Teklif', kazanildi: 'Kazanıldı', kaybedildi: 'Kaybedildi' };
export const stages = Object.keys(stageLabels) as Stage[];
export const sourceLabels: Record<Source, string> = { ilan: 'İlan formu', tur: '3B tur', telefon: 'Telefon', fuar: 'Fuar', referans: 'Referans' };

const KEY = 'tp-admin';
const DAY = 864e5;

/* deterministic random so every demo looks the same */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const iso = (t: number) => new Date(t).toISOString();

const PEOPLE = ['Can Yıldırım', 'Elif Şahin', 'Burak Özkan', 'Zeynep Arslan', 'Emre Koç', 'Ayşe Demirtaş', 'Kerem Aksoy', 'Derya Uslu', 'Onur Ekinci', 'Pınar Güler', 'Tolga Sezer', 'İpek Karaca', 'Hakan Bilgin', 'Melis Oral', 'Serkan Tan', 'Gizem Polat', 'Levent Kurt', 'Nazlı Erdem', 'Umut Çelik', 'Sibel Akın', 'Mark Hollis', 'Anna Berg', 'Luca Ferri', 'Sofia Lind'];
const MSGS = [
  'Ekspertiz raporunu görebilir miyim?', 'Hafta sonu denizde görmek isteriz.', 'Takas olarak 2018 model sport cruiser verebilirim.',
  'Fiyatta pazarlık payı var mı?', 'Bağlama yeri devredilebiliyor mu?', 'Finansman seçeneklerini konuşmak isterim.',
  'Motor saatleri ve son bakım tarihi nedir?', 'Yurt dışına teslim mümkün mü?', 'Charter geliri hakkında bilgi alabilir miyim?',
];

export const USERS: User[] = [
  { id: 'u1', name: 'Deniz Arman', email: 'deniz@teknepazari.demo', role: 'Yönetici', last: '', twofa: true },
  { id: 'u2', name: 'Selin Kaya', email: 'selin@teknepazari.demo', role: 'Editör', last: '', twofa: true },
  { id: 'u3', name: 'Mert Aydın', email: 'mert@teknepazari.demo', role: 'Satış', last: '', twofa: false },
  { id: 'u4', name: 'Ece Tunç', email: 'ece@novamar.demo', role: 'Bayi', dealer: 'novamar', last: '', twofa: true },
  { id: 'u5', name: 'Kaan Uçar', email: 'kaan@karayel.demo', role: 'Bayi', dealer: 'karayel', last: '', twofa: false },
];

function seed(): State {
  const r = rng(42);
  const now = Date.now();
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];

  const boats: ABoat[] = baseBoats.map((b) => {
    const age = Math.max(1, (now - Date.parse(b.listed)) / DAY);
    const pull = (b.badges.includes('featured') ? 1.8 : 1) * (0.6 + r());
    const views = Math.round((140 + age * 22) * pull);
    const tours = Math.round(views * (0.32 + r() * 0.22));
    return { ...structuredClone(b), status: 'yayinda', views, tours, tourDone: Math.round(tours * (0.38 + r() * 0.25)), updated: b.listed };
  });
  boats.find((b) => b.slug === 'kalyon-26')!.status = 'satildi'; // sold last month: shows the flow
  const live = boats.filter((b) => b.status === 'yayinda');

  const leads: Lead[] = [];
  for (let i = 0; i < 34; i++) {
    const b = r() < 0.55 ? pick(live.filter((x) => x.badges.includes('featured'))) : pick(live);
    const daysAgo = Math.pow(r(), 1.6) * 44;
    const st: Stage = daysAgo < 3 ? (r() < 0.75 ? 'yeni' : 'gorusme') : pick(['gorusme', 'gorusme', 'gosterim', 'teklif', 'kazanildi', 'kaybedildi', 'kaybedildi']);
    const name = PEOPLE[i % PEOPLE.length];
    const src: Source = r() < 0.45 ? 'tur' : pick(['ilan', 'ilan', 'telefon', 'fuar', 'referans']);
    const at = now - daysAgo * DAY - r() * 8 * 3600e3;
    const lead: Lead = {
      id: `L-${1040 + i}`, at: iso(at), name, boat: b.slug, source: src,
      email: `${name.split(' ')[0].toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]!)}@ornek.demo`,
      phone: `+90 5${30 + Math.floor(r() * 20)} 000 ${String(10 + i).padStart(2, '0')} ${String(Math.floor(r() * 90) + 10)}`,
      subject: src === 'tur' ? 'Denizde gösterim talebi' : pick(['Fiyat ve müsaitlik', 'Takas / finansman', 'Ekspertiz raporu']),
      msg: pick(MSGS), stage: st, owner: pick(['u3', 'u3', 'u1', 'u2']), notes: [],
    };
    if (st !== 'yeni') lead.notes.push({ at: iso(at + 5 * 3600e3), who: 'Mert Aydın', text: 'Arandı, bilgi verildi. Gösterim için uygun gün soruldu.' });
    if (st === 'teklif' || st === 'kazanildi') lead.offer = Math.round(((b.price ?? 500000) * (0.9 + r() * 0.07)) / 1000) * 1000;
    leads.push(lead);
  }
  leads.sort((a, b) => b.at.localeCompare(a.at));

  const subs: Sub[] = [
    { id: 'S-201', at: iso(now - 0.3 * DAY), type: 'yelkenli', make: 'Rüzgar 41', year: 2016, length: 12.4, price: 168000, city: 'Didim', name: 'Volkan Ateş', phone: '+90 532 000 11 22', msg: 'Tek sahip, 2024 yelkenleri yeni.', status: 'bekliyor' },
    { id: 'S-200', at: iso(now - 1.2 * DAY), type: 'motoryat', make: 'Lodos 21 Fly', year: 2019, length: 21, price: 1890000, city: 'Kaş', name: 'Ebru Yalçın', phone: '+90 533 000 44 55', msg: 'Kış bakımı tamam, ekspertiz hazır.', status: 'bekliyor' },
    { id: 'S-199', at: iso(now - 2.6 * DAY), type: 'surat', make: 'Dalga 22 RIB', year: 2022, length: 6.8, price: 58000, city: 'Çeşme', name: 'Ozan Kılıç', phone: '+90 535 000 66 77', status: 'bekliyor' },
    { id: 'S-196', at: iso(now - 9 * DAY), type: 'gulet', make: 'Ahşap gulet 24 m', year: 2004, length: 24, price: 890000, city: 'Bodrum', name: 'Recep Önal', status: 'reddedildi' },
  ];

  const traffic = Array.from({ length: 30 }, (_, i) => {
    const t = now - (29 - i) * DAY;
    const wd = new Date(t).getDay();
    const base = 1650 + i * 18 + (wd === 0 || wd === 6 ? 520 : 0);
    const views = Math.round(base * (0.88 + r() * 0.24));
    return { d: iso(t).slice(0, 10), views, tours: Math.round(views * (0.36 + r() * 0.08)) };
  });

  const users = USERS.map((u, i) => ({ ...u, last: iso(now - (i * 0.9 + r()) * DAY) }));
  const log: Log[] = [
    { at: iso(now - 0.2 * DAY), who: 'Selin Kaya', text: 'Mistral 72 ilanında fotoğrafları güncelledi', href: '/yonetim/ilan?id=mistral-72' },
    { at: iso(now - 0.6 * DAY), who: 'Mert Aydın', text: 'L-1043 talebini “Gösterim” aşamasına taşıdı', href: '/yonetim/talepler' },
    { at: iso(now - 1.4 * DAY), who: 'Deniz Arman', text: 'Novamar 62 Fly fiyatını € 1.790.000 → € 1.650.000 yaptı', href: '/yonetim/ilan?id=novamar-62-fly' },
    { at: iso(now - 3.1 * DAY), who: 'Ece Tunç', text: 'Dalga 26 RIB ilanını yayına aldı', href: '/yonetim/ilan?id=dalga-26-rib' },
    { at: iso(now - 21 * DAY), who: 'Deniz Arman', text: 'Kalyon 26 ilanını “Satıldı” olarak işaretledi', href: '/yonetim/ilan?id=kalyon-26' },
  ];

  return {
    v: 2, boats, dealers: structuredClone(baseDealers), leads, subs, users, log, traffic,
    settings: { siteName: 'Teknepazarı', rates: { USD: 1.08, TRY: 47.5 }, commission: 2.5, autoTour: true, moderation: true, leadSla: 4 },
  };
}

let cache: State | null = null;
export const me = () => JSON.parse(sessionStorage.getItem('tp-session') || 'null') as { id: string; name: string; role: string } | null;

export function load(): State {
  if (cache) return cache;
  let s: State | null = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!s || s.v !== 2) s = seed();
  // forms filled on the public site since the last visit
  const inbox = takeInbox();
  for (const it of inbox) {
    if (it.kind === 'lead') {
      const id = `L-${1100 + s.leads.length}`;
      s.leads.unshift({ id, at: it.at, name: it.name, email: it.email, phone: it.phone, boat: it.boat, source: it.source, subject: it.subject, msg: it.msg, date: it.date, stage: 'yeni', owner: 'u3', notes: [] });
      s.log.unshift({ at: it.at, who: 'Site', text: `Yeni talep: ${it.name} · ${boatName(s, it.boat)}`, href: '/yonetim/talepler?id=' + id });
    } else {
      const id = `S-${210 + s.subs.length}`;
      s.subs.unshift({ id, at: it.at, type: it.type, make: it.make, year: it.year, length: it.length, price: it.price, city: it.city, name: it.name, phone: it.phone, msg: it.msg, status: 'bekliyor' });
      s.log.unshift({ at: it.at, who: 'Site', text: `Yeni ilan başvurusu: ${it.make}`, href: '/yonetim/onay' });
    }
  }
  cache = s;
  save(s);
  return s;
}

export function save(s: State = load()) {
  s.log = s.log.slice(0, 200);
  localStorage.setItem(KEY, JSON.stringify(s));
  // what the public pages read (price + status)
  const live: Record<string, { price: number | null; oldPrice?: number; status: Status }> = {};
  for (const b of s.boats) live[b.slug] = { price: b.price, oldPrice: b.oldPrice, status: b.status };
  localStorage.setItem('tp-live', JSON.stringify(live));
  localStorage.setItem('tp-rates', JSON.stringify(s.settings.rates));
}

export function log(text: string, href?: string) {
  const s = load();
  s.log.unshift({ at: new Date().toISOString(), who: me()?.name ?? 'Sistem', text, href });
  save(s);
}

export function reset() {
  localStorage.removeItem(KEY);
  localStorage.removeItem('tp-live');
  localStorage.removeItem('tp-rates');
  cache = null;
}

export const boatBySlug = (s: State, slug: string) => s.boats.find((b) => b.slug === slug);
export const boatName = (s: State, slug: string) => {
  const b = boatBySlug(s, slug);
  return b ? `${b.make} ${b.model}` : slug;
};
export const userName = (s: State, id: string) => s.users.find((u) => u.id === id)?.name ?? '—';

export const eur = (v: number | null | undefined) => (v == null ? '—' : `€ ${Math.round(v).toLocaleString('tr-TR')}`);
export const eurShort = (v: number) =>
  v >= 1e6 ? `€ ${(v / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} M` : v >= 1e3 ? `€ ${Math.round(v / 1e3).toLocaleString('tr-TR')} B` : `€ ${v}`;
export const num = (v: number, d = 0) => v.toLocaleString('tr-TR', { maximumFractionDigits: d });

export function ago(isoStr: string) {
  const m = (Date.now() - Date.parse(isoStr)) / 6e4;
  if (m < 1) return 'şimdi';
  if (m < 60) return `${Math.round(m)} dk önce`;
  if (m < 60 * 24) return `${Math.round(m / 60)} sa önce`;
  const d = Math.round(m / 1440);
  return d < 31 ? `${d} gün önce` : new Date(isoStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
