/* Panel chrome: user box, counters, notifications, Ctrl+K palette, toast, mobile menu. */
import { load, me, ago, esc, boatName, stageLabels, statusLabels } from './store';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function toast(msg: string, undo?: () => void) {
  const t = $('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Geri al</button>' : ''}`;
  if (undo) t.querySelector('button')!.addEventListener('click', () => { undo(); t.classList.remove('on'); }, { once: true });
  t.classList.add('on');
  clearTimeout((t as any)._t);
  (t as any)._t = setTimeout(() => t.classList.remove('on'), undo ? 5000 : 2400);
}

const user = me();
if (user) {
  document.querySelectorAll('[data-me-name]').forEach((e) => (e.textContent = user.name));
  document.querySelectorAll('[data-me-role]').forEach((e) => (e.textContent = user.role));
  document.querySelectorAll('[data-me-initials]').forEach((e) => (e.textContent = user.name.split(' ').map((p) => p[0]).join('')));
}
$('logout').addEventListener('click', () => {
  sessionStorage.removeItem('tp-session');
  location.href = '/yonetim/giris';
});

export function paintCounts() {
  const s = load();
  const set = (k: string, n: number) => document.querySelectorAll(`[data-count="${k}"]`).forEach((e) => (e.textContent = n ? String(n) : ''));
  set('talepler', s.leads.filter((l) => l.stage === 'yeni').length);
  set('onay', s.subs.filter((x) => x.status === 'bekliyor').length);
  const seen = Number(localStorage.getItem('tp-bell-seen') || 0);
  set('bell', s.log.filter((l) => Date.parse(l.at) > seen).length);
}
paintCounts();

/* notifications */
const bell = $('bell');
const pop = $('bell-pop');
bell.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = pop.hidden;
  pop.hidden = !open;
  bell.setAttribute('aria-expanded', String(open));
  if (open) {
    const s = load();
    $('bell-feed').innerHTML = s.log.slice(0, 8).map((l) => `<li><span class="avatar avatar--sm">${esc(l.who.split(' ').map((p) => p[0]).join('').slice(0, 2))}</span><span>${l.href ? `<a href="${l.href}">${esc(l.text)}</a>` : esc(l.text)}<br><span class="mute" style="font-size:11.5px">${esc(l.who)}</span></span><span class="when">${ago(l.at)}</span></li>`).join('');
    localStorage.setItem('tp-bell-seen', String(Date.now()));
    paintCounts();
  }
});
document.addEventListener('click', (e) => {
  if (!pop.hidden && !pop.contains(e.target as Node)) { pop.hidden = true; bell.setAttribute('aria-expanded', 'false'); }
});

/* mobile menu */
const side = $('side');
const scrim = $('scrim');
$('menu').addEventListener('click', () => { side.classList.add('on'); scrim.classList.add('on'); });
scrim.addEventListener('click', () => { side.classList.remove('on'); if (!document.querySelector('.drawer.on')) scrim.classList.remove('on'); });

/* command palette */
type Hit = { grp: string; label: string; sub?: string; href: string };
const cmdk = $('cmdk');
const q = $<HTMLInputElement>('cmdk-q');
const list = $('cmdk-list');
let hits: Hit[] = [];
let sel = 0;
const PAGES: Hit[] = [
  { grp: 'Sayfalar', label: 'Gösterge paneli', href: '/yonetim' },
  { grp: 'Sayfalar', label: 'Talepler', href: '/yonetim/talepler' },
  { grp: 'Sayfalar', label: 'İlanlar', href: '/yonetim/ilanlar' },
  { grp: 'Sayfalar', label: 'Onay kuyruğu', href: '/yonetim/onay' },
  { grp: 'Sayfalar', label: 'Bayiler', href: '/yonetim/bayiler' },
  { grp: 'Sayfalar', label: 'Ayarlar ve kullanıcılar', href: '/yonetim/ayarlar' },
  { grp: 'İşlemler', label: 'Yeni ilan oluştur', href: '/yonetim/ilan?yeni=1' },
  { grp: 'İşlemler', label: 'Siteyi yeni sekmede aç', href: '/' },
];
const norm = (v: string) => v.toLocaleLowerCase('tr');

function search() {
  const s = load();
  const t = norm(q.value.trim());
  const boats: Hit[] = s.boats.map((b) => ({ grp: 'İlanlar', label: `${b.year} ${b.make} ${b.model}`, sub: statusLabels[b.status], href: `/yonetim/ilan?id=${b.slug}` }));
  const leads: Hit[] = s.leads.map((l) => ({ grp: 'Talepler', label: `${l.name} · ${boatName(s, l.boat)}`, sub: `${l.id} · ${stageLabels[l.stage]}`, href: `/yonetim/talepler?id=${l.id}` }));
  const all = [...PAGES, ...boats, ...leads];
  hits = (t ? all.filter((h) => norm(`${h.label} ${h.sub ?? ''}`).includes(t)) : [...PAGES, ...boats.slice(0, 4)]).slice(0, 14);
  sel = 0;
  let g = '';
  list.innerHTML = hits.length
    ? hits.map((h, i) => `${h.grp !== g ? `<li class="grp">${(g = h.grp)}</li>` : ''}<li><a href="${h.href}" role="option" data-i="${i}" aria-selected="${i === 0}">${esc(h.label)}<small>${esc(h.sub ?? '')}</small></a></li>`).join('')
    : '<li class="empty">Sonuç yok</li>';
}
function openCmdk() { cmdk.hidden = false; q.value = ''; search(); q.focus(); }
function closeCmdk() { cmdk.hidden = true; }
$('open-cmdk').addEventListener('click', openCmdk);
q.addEventListener('input', search);
cmdk.addEventListener('click', (e) => { if (e.target === cmdk) closeCmdk(); });
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk.hidden ? openCmdk() : closeCmdk(); return; }
  if (cmdk.hidden) return;
  if (e.key === 'Escape') closeCmdk();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
    list.querySelectorAll('a').forEach((a) => a.setAttribute('aria-selected', String(Number(a.dataset.i) === sel)));
    list.querySelector(`a[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  if (e.key === 'Enter' && hits[sel]) location.href = hits[sel].href;
});
