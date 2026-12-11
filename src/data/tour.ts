import type { Chapter } from '../config';
import { type Boat, typeLabels, dealerById } from './boats';

const n = (v: number, d = 0) => v.toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d });

/** Nine chapters for the drone tour, one per camera keyframe (see src/scripts/flight.ts). */
export function tourChapters(b: Boat): Chapter[] {
  const interior = b.type !== 'surat';
  const where = b.city === 'İstanbul' ? 'Marmara' : 'Ege';
  const power = b.type === 'yelkenli' || (b.type === 'katamaran' && b.build.power !== true)
    ? ['Yelken', 'Rüzgârla <em>sessizce</em> yol alır.', `${b.engine.hp} hp yardımcı motor, ${b.hullType.toLowerCase()} gövde ve dengeli bir yelken planı. Motor sesine değil, rüzgâra güvenen bir seyir.`]
    : ['Performans', 'Gücünü <em>sessizce</em> taşır.', `${b.engine.count} × ${n(b.engine.hp)} hp ${b.engine.make.toLowerCase()}, ${b.hullType.toLowerCase()} gövde. Hızlı, dengeli ve kontrollü.`];
  const salon = b.type === 'gulet' ? 'Ahşap salon' : b.type === 'yelkenli' ? 'İç salon' : 'Ana salon';
  return [
    {
      nav: 'Başlangıç',
      eyebrow: `${b.make} · ${b.model}`,
      title: `${b.model}<br/><em>drone turu.</em>`,
      text: 'Kaydırın. Drone kalkıyor; tekneyi dışından içine kadar gezin.',
      align: 'center',
    },
    {
      nav: 'Yaklaşma',
      eyebrow: `01 · ${b.city}, ${where}`,
      title: `Ufukta <em>${n(b.length, 1)} metre.</em>`,
      text: `${b.year} model ${typeLabels[b.type].toLowerCase()}, ${b.city} açıklarında demirli. ${b.condition === 'yeni' ? 'Sıfır, teslime hazır.' : 'İkinci el, bakımlı.'}`,
      align: 'left',
    },
    {
      nav: 'Gövde',
      eyebrow: '02 · Gövde',
      title: 'Suyu yaran <em>çizgiler.</em>',
      text: `${b.hullMaterial} gövde, ${b.hullType.toLowerCase()} karena. ${n(b.displacement, 1)} ton deplasman.`,
      align: 'right',
      stats: [[`${n(b.length, 1)} m`, 'Tam boy'], [`${n(b.beam, 1)} m`, 'Genişlik'], [`${n(b.draft, 1)} m`, 'Su çekimi']],
    },
    {
      nav: power[0],
      eyebrow: `03 · ${power[0]}`,
      title: power[1],
      text: power[2],
      align: 'left',
      stats: [[`${b.maxSpeed} kn`, 'Azami hız'], [`${b.cruiseSpeed} kn`, 'Seyir hızı'], [`${n(b.engine.count * b.engine.hp)}`, 'Toplam hp']],
    },
    {
      nav: 'Güverte',
      eyebrow: '04 · Kuşbakışı',
      title: 'Her metresi <em>yaşanacak alan.</em>',
      text: `${b.guests} misafire kadar günlük kullanım, ${b.berths} yatak. Güneşlenme alanları, oturma grupları ve geniş güverte.`,
      align: 'right',
      stats: [[`${b.cabins}`, 'Kabin'], [`${b.berths}`, 'Yatak'], [`${b.heads}`, 'Banyo']],
    },
    {
      nav: interior ? 'Giriş' : 'Kıç',
      eyebrow: '05 · Kıç güverte',
      title: interior ? 'Kapı <em>aralanıyor.</em>' : 'Denize <em>açılan kapı.</em>',
      text: interior ? 'Yüzme platformundan kıç güverteye, oradan da salona. Drone sizi içeri alıyor.' : 'Geniş yüzme platformu, güneşlenme minderi ve kokpite tek adımda geçiş.',
      align: 'left',
    },
    {
      nav: interior ? 'Salon' : 'Kokpit',
      eyebrow: `06 · ${interior ? salon : 'Kokpit'}`,
      title: interior ? 'İçeri <em>hoş geldiniz.</em>' : 'Herkes için <em>yer var.</em>',
      text: interior ? 'Doğal ahşap, mermer ve yumuşak dokular. Gün ışığı her açıdan içeri giriyor.' : `${b.guests} kişilik kokpit, oturma grupları ve gölgelik.`,
      align: 'right',
    },
    {
      nav: interior ? 'Yaşam' : 'Dümen',
      eyebrow: `07 · ${interior ? 'Yaşam alanı' : 'Dümen'}`,
      title: interior ? 'Ev konforu, <em>deniz manzarası.</em>' : 'Kontrol <em>sizde.</em>',
      text: interior ? 'Oturma grubu, yemek alanı ve sıcak ışıklar. Akşam yemeği için hazır.' : 'Dokunmatik plotter, ergonomik dümen koltukları ve tam görüş.',
      align: 'left',
    },
    {
      nav: 'Manzara',
      eyebrow: '08 · Manzara',
      title: 'Sıradaki adım <em>sizin.</em>',
      text: `${dealerById(b.dealer).name} ile görüşün, tekneyi denizde görün.`,
      align: 'center',
    },
  ];
}
