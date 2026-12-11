/* Small dependency-free SVG charts: one series each, crosshair + tooltip. */
type Pt = { label: string; v: number };

const fmtN = (v: number) => v.toLocaleString('tr-TR');

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export function lineChart(host: HTMLElement, data: Pt[], opts: { unit: string; height?: number }) {
  const W = Math.max(320, host.clientWidth);
  const H = opts.height ?? 240;
  const m = { t: 12, r: 12, b: 26, l: 44 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const max = niceMax(Math.max(...data.map((d) => d.v)) * 1.08);
  const x = (i: number) => m.l + (i / (data.length - 1)) * iw;
  const y = (v: number) => m.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join('');
  const area = `${path}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const every = Math.ceil(data.length / 6);
  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${opts.unit}, ${data[0].label} – ${data[data.length - 1].label}">
      <defs><linearGradient id="lg-${host.id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--series-1)" stop-opacity=".18"/><stop offset="1" stop-color="var(--series-1)" stop-opacity="0"/></linearGradient></defs>
      <g class="grid">${ticks.map((t) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>
      <g class="axis">
        ${ticks.map((t) => `<text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${t >= 1000 ? `${fmtN(t / 1000)} B` : fmtN(t)}</text>`).join('')}
        ${data.map((d, i) => (i % every === 0 || i === data.length - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${d.label}</text>` : '')).join('')}
      </g>
      <path d="${area}" fill="url(#lg-${host.id})"/>
      <path d="${path}" fill="none" stroke="var(--series-1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <line class="xh" y1="${m.t}" y2="${m.t + ih}" stroke="var(--ink-2)" stroke-dasharray="3 3" opacity="0"/>
      <circle class="dot" r="5" fill="var(--series-1)" stroke="#fff" stroke-width="2" opacity="0"/>
      <rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/>
    </svg><div class="tip"></div>`;
  const svg = host.querySelector('svg')!;
  const xh = svg.querySelector<SVGLineElement>('.xh')!;
  const dot = svg.querySelector<SVGCircleElement>('.dot')!;
  const tip = host.querySelector<HTMLElement>('.tip')!;
  const hit = svg.querySelector('.hit')!;
  const show = (i: number) => {
    const d = data[i];
    xh.setAttribute('x1', String(x(i))); xh.setAttribute('x2', String(x(i))); xh.setAttribute('opacity', '.5');
    dot.setAttribute('cx', String(x(i))); dot.setAttribute('cy', String(y(d.v))); dot.setAttribute('opacity', '1');
    const scale = host.clientWidth / W;
    tip.style.left = `${x(i) * scale}px`;
    tip.style.top = `${y(d.v) * scale}px`;
    tip.innerHTML = `${d.label}<br><b>${fmtN(d.v)}</b> ${opts.unit}`;
    tip.classList.add('on');
  };
  const hide = () => { xh.setAttribute('opacity', '0'); dot.setAttribute('opacity', '0'); tip.classList.remove('on'); };
  hit.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect();
    const px = ((e as PointerEvent).clientX - r.left) * (W / r.width);
    show(Math.max(0, Math.min(data.length - 1, Math.round(((px - m.l) / iw) * (data.length - 1)))));
  });
  hit.addEventListener('pointerleave', hide);
}

export function sparkline(values: number[]) {
  const W = 200, H = 34;
  const max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * W).toFixed(1)},${(H - 3 - ((v - min) / (max - min || 1)) * (H - 6)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--series-1)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
