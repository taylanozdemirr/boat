/* Shared marketplace behaviour: currency switch, favourites, toast. */
import { liveOverrides } from './inbox';
type Cur = 'EUR' | 'USD' | 'TRY';
const RATE: Record<Cur, number> = { EUR: 1, USD: 1.08, TRY: 47.5 };
// exchange rates set in the admin panel (demo: same browser)
try { Object.assign(RATE, JSON.parse(localStorage.getItem('tp-rates') || '{}')); } catch {}
const SYM: Record<Cur, string> = { EUR: '€', USD: '$', TRY: '₺' };

export const getCur = (): Cur => (localStorage.getItem('cur') as Cur) || 'EUR';
export const fmt = (eur: number, c: Cur = getCur()) => `${SYM[c]} ${Math.round(eur * RATE[c]).toLocaleString('tr-TR')}`;

export function paintPrices(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-eur]').forEach((el) => {
    const v = Number(el.dataset.eur);
    if (v) el.textContent = fmt(v);
  });
}

export const getFavs = (): string[] => JSON.parse(localStorage.getItem('favs') || '[]');
const setFavs = (f: string[]) => localStorage.setItem('favs', JSON.stringify(f));

export function paintFavs() {
  const f = getFavs();
  document.querySelectorAll<HTMLElement>('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', String(f.includes(b.dataset.fav!))));
  document.querySelectorAll<HTMLElement>('[data-fav-count]').forEach((b) => (b.textContent = f.length ? String(f.length) : ''));
}

let tt = 0;
export function toast(msg: string) {
  const t = document.querySelector<HTMLElement>('.toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(tt);
  tt = window.setTimeout(() => t.classList.remove('on'), 2200);
}

document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fav]');
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const s = b.dataset.fav!;
  const f = getFavs();
  const on = !f.includes(s);
  setFavs(on ? [...f, s] : f.filter((x) => x !== s));
  paintFavs();
  toast(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
  document.dispatchEvent(new CustomEvent('favs'));
});

const cur = document.getElementById('cur') as HTMLSelectElement | null;
if (cur) {
  cur.value = getCur();
  cur.addEventListener('change', () => {
    localStorage.setItem('cur', cur.value);
    paintPrices();
    document.dispatchEvent(new CustomEvent('cur'));
  });
}
/* Price and status edits made in the admin panel (demo: same browser). */
function applyLive() {
  const live = liveOverrides();
  const apply = (root: HTMLElement, slug: string, priceSel: string) => {
    const o = live[slug];
    if (!o) return;
    const span = root.querySelector<HTMLElement>(priceSel);
    if (span) {
      span.dataset.eur = o.price == null ? '' : String(o.price);
      if (o.price == null) span.textContent = 'Fiyat sorunuz';
    }
    if (root.dataset.price !== undefined) root.dataset.price = o.price == null ? '' : String(o.price);
    root.classList.toggle('is-sold', o.status === 'satildi');
    root.classList.toggle('is-off', o.status === 'taslak' || o.status === 'arsiv');
  };
  document.querySelectorAll<HTMLElement>('.bcard[data-slug]').forEach((c) => apply(c, c.dataset.slug!, '.price > span[data-eur]'));
  document.querySelectorAll<HTMLElement>('[data-live]').forEach((c) => apply(c, c.dataset.live!, '.price > span[data-eur]'));
}
applyLive();
paintPrices();
paintFavs();
