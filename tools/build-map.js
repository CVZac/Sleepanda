// Builds assets/img/china-map.svg and the destination markers in index.html.
// China's provinces: tools/china.json, from Apache ECharts 4.9.0 (Apache-2.0).
// Neighbouring countries: tools/neighbours.json, from Natural Earth 1:50m via world-atlas (public domain).
// Run: node tools/build-map.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const geo = require('./china.json');
const neighbours = require('./neighbours.json').filter(c => c.name !== 'Siachen Glacier');

const PLACES = [
  { name: 'Hangzhou &amp; Moganshan', lon: 120.0, lat: 30.4, main: true, mleft: true },
  { name: 'Chengdu &amp; Mount Qingcheng', lon: 103.8, lat: 30.8, main: true, mwest: true },
  { name: 'Sanya &amp; Wuzhishan', lon: 109.5, lat: 18.5, main: true },
  { name: 'Wudang', lon: 111.0, lat: 32.4, kind: 'res', note: 'In reserve', up: true },
  { name: 'Wuyishan', lon: 118.0, lat: 27.7, kind: 'res', note: 'In reserve' },
  // Extensions: added after a programme, not sleep bases (two of them are far above the 1,200 m limit)
  { name: 'Lhasa', lon: 91.1, lat: 29.65, kind: 'ext', note: 'Tibet · 3,650 m', left: true },
  { name: 'Hulunbuir Grasslands', lon: 119.8, lat: 49.2, kind: 'ext', note: 'Inner Mongolia · 650 m', mleft: true },
  { name: 'Lijiang &amp; Shangri-La', lon: 100.0, lat: 27.3, kind: 'ext', note: 'Yunnan · 2,400–3,300 m', left: true },
];
const HIGHLIGHT = ['330000', '510000', '460000']; // Zhejiang, Sichuan, Hainan
const W = 1800, H = 960;          // full-bleed canvas
const CHINA_W = 960, CX = 900, CY = 440; // China's width and centre on that canvas

// --- decode ECharts' compressed coordinates
function decode(str, off) {
  const out = []; let px = off[0], py = off[1];
  for (let i = 0; i < str.length; i += 2) {
    let x = str.charCodeAt(i) - 64, y = str.charCodeAt(i + 1) - 64;
    x = (x >> 1) ^ -(x & 1); y = (y >> 1) ^ -(y & 1);
    px += x; py += y; out.push([px / 1024, py / 1024]);
  }
  return out;
}
const provinces = geo.features.map(f => {
  const g = f.geometry, rings = [];
  if (g.type === 'Polygon') g.coordinates.forEach((c, i) => rings.push(decode(c, g.encodeOffsets[i])));
  else g.coordinates.forEach((p, i) => p.forEach((c, j) => rings.push(decode(c, g.encodeOffsets[i][j]))));
  return { id: String(f.id), rings };
});

// --- Albers equal-area conic, the usual choice for China
const rad = d => d * Math.PI / 180;
const p1 = rad(25), p2 = rad(47), l0 = rad(105), p0 = rad(36);
const n = (Math.sin(p1) + Math.sin(p2)) / 2, C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1);
const rho = p => Math.sqrt(Math.max(0, C - 2 * n * Math.sin(p))) / n, rho0 = rho(p0);
const raw = (lon, lat) => { const t = n * (rad(lon) - l0), r = rho(rad(lat)); return [r * Math.sin(t), -(rho0 - r * Math.cos(t))]; };

let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
provinces.forEach(p => p.rings.forEach(r => r.forEach(([a, b]) => { const [x, y] = raw(a, b); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
const k = CHINA_W / (x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
const proj = (lon, lat) => { const [x, y] = raw(lon, lat); return [(x - mx) * k + CX, (y - my) * k + CY]; };
const f1 = v => v.toFixed(1).replace(/\.0$/, '');

// Project a ring, drop it if it is off canvas, and thin points closer than `gap` px
function ringPath(ring, gap) {
  const pts = ring.map(c => proj(...c));
  if (!pts.some(([x, y]) => x > -60 && x < W + 60 && y > -60 && y < H + 60)) return '';
  const keep = [pts[0]];
  for (const p of pts) { const q = keep[keep.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= gap) keep.push(p); }
  if (keep.length < 4) return '';
  return 'M' + keep.map(p => p.map(f1).join(' ')).join('L') + 'Z';
}
const land = provinces.map(p => `<path id="p${p.id}" d="${p.rings.map(r => ringPath(r, 0)).join('')}"/>`).join('\n');
const world = neighbours.map(c => c.rings.map(r => ringPath(r, 1.2)).join('')).filter(Boolean).map(d => `<path d="${d}"/>`).join('\n');

// --- graticule every 10 degrees
let grat = '';
for (let lon = 40; lon <= 170; lon += 10) { const pts = []; for (let lat = -5; lat <= 70; lat += 2.5) pts.push(proj(lon, lat).map(f1).join(' ')); grat += `<path d="M${pts.join('L')}"/>`; }
for (let lat = 0; lat <= 60; lat += 10) { const pts = []; for (let lon = 30; lon <= 180; lon += 2.5) pts.push(proj(lon, lat).map(f1).join(' ')); grat += `<path d="M${pts.join('L')}"/>`; }

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<g id="land">
${land}
</g>
<pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V4" stroke="#fff" stroke-opacity=".07" stroke-width=".6"/></pattern>
<pattern id="hatchHi" width="3.500" height="3.500" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3.500" stroke="#fb9826" stroke-opacity=".55" stroke-width=".8"/></pattern>
</defs>
<g fill="none" stroke="#fff" stroke-opacity=".09" stroke-width=".6" stroke-dasharray="1 7">${grat}</g>
<g fill="#0b2128" stroke="#fff" stroke-opacity=".28" stroke-width=".7" stroke-linejoin="round">
${world}
</g>
<use xlink:href="#land" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linejoin="round"/>
<use xlink:href="#land" fill="#0f323c" stroke="#0f323c" stroke-width=".5"/>
<use xlink:href="#land" fill="url(#hatch)" stroke="#fff" stroke-opacity=".16" stroke-width=".5" stroke-linejoin="round"/>
${HIGHLIGHT.map(id => `<use xlink:href="#p${id}" fill="#fb9826" fill-opacity=".1"/><use xlink:href="#p${id}" fill="url(#hatchHi)" stroke="#fb9826" stroke-opacity=".8" stroke-width=".9" stroke-linejoin="round"/>`).join('\n')}
</svg>`;
fs.writeFileSync(path.join(root, 'assets/img/china-map.svg'), svg);

// --- markers and graticule ticks, as HTML so they use the page font
const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
const dots = PLACES.map(p => {
  const [x, y] = proj(p.lon, p.lat);
  const sub = p.note || `${p.lat.toFixed(1)}°N&ensp;${p.lon.toFixed(1)}°E`;
  return `    <span class="dot${p.main ? ' dot--lg' : ''}${p.kind ? ' dot--' + p.kind : ''}" style="--x:${pct(x, W)};--y:${pct(y, H)}"${p.left ? ' data-left' : ''}${p.mleft ? ' data-mleft' : ''}${p.up ? ' data-up' : ''}${p.mwest ? ' data-mwest' : ''}${p.mbelow ? ' data-mbelow' : ''}><i>${p.name}<small>${sub}</small></i></span>`;
});
// where a parallel or meridian meets the left or bottom edge of the canvas
const edge = (fn, target, axis, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; (fn(m)[axis] < target) === (fn(a)[axis] < target) ? a = m : b = m; } return fn(a); };
const ticks = [];
for (const lat of [10, 20, 30, 40, 50]) { const [, y] = edge(lon => proj(lon, lat), 44, 0, -20, 105); ticks.push(`    <span class="tick tick--lat" style="--y:${pct(y, H)}">${lat}°N</span>`); }
for (const lon of [80, 90, 100, 110, 120, 130]) { const [x] = edge(lat => proj(lon, lat), H * 0.93, 1, 40, -20); ticks.push(`    <span class="tick tick--lon" style="--x:${pct(x, W)}">${lon}°E</span>`); }

const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const block = `<div class="map reveal" style="--ratio:${W} / ${H}" role="img" aria-label="Map of China and its neighbours showing Sleepanda bases near Hangzhou, Chengdu and Sanya">
    <img src="assets/img/china-map.svg" alt="" loading="lazy" width="${W}" height="${H}">
${ticks.join('\n')}
${dots.join('\n')}
    <ul class="legend"><li class="legend--base">Sleep base</li><li class="legend--ext">Extension</li><li class="legend--res">In reserve</li></ul>
  </div>`;
html = html.replace(/<div class="map reveal"[\s\S]*?\n  <\/div>/, block);
fs.writeFileSync(file, html);
console.log(`map ${W}x${H}, ${(svg.length / 1024).toFixed(0)} KB`);
