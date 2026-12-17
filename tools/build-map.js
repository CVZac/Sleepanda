// Builds assets/img/china-map.svg and the destination markers in index.html.
// Province outlines: tools/china.json, from Apache ECharts 4.9.0 (Apache-2.0).
// Run: node tools/build-map.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const geo = require('./china.json');

const PLACES = [
  { name: 'Hangzhou &amp; Moganshan', lon: 120.0, lat: 30.4, main: true, mleft: true },
  { name: 'Chengdu &amp; Mount Qingcheng', lon: 103.8, lat: 30.8, main: true, left: true },
  { name: 'Sanya &amp; Wuzhishan', lon: 109.5, lat: 18.5, main: true },
  { name: 'Wudang', lon: 111.0, lat: 32.4, note: 'In reserve' },
  { name: 'Wuyishan', lon: 118.0, lat: 27.7, note: 'In reserve' },
];
const HIGHLIGHT = ['330000', '510000', '460000']; // Zhejiang, Sichuan, Hainan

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
const rho = p => Math.sqrt(C - 2 * n * Math.sin(p)) / n, rho0 = rho(p0);
const raw = (lon, lat) => { const t = n * (rad(lon) - l0), r = rho(rad(lat)); return [r * Math.sin(t), -(rho0 - r * Math.cos(t))]; };

let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
provinces.forEach(p => p.rings.forEach(r => r.forEach(([a, b]) => { const [x, y] = raw(a, b); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
const W = 1200, PAD = 70, k = (W - PAD * 2) / (x1 - x0), H = Math.round((y1 - y0) * k + PAD * 2);
const proj = (lon, lat) => { const [x, y] = raw(lon, lat); return [(x - x0) * k + PAD, (y - y0) * k + PAD]; };
const f1 = v => v.toFixed(1).replace(/\.0$/, '');

const d = p => p.rings.filter(r => r.length > 3).map(r => 'M' + r.map(c => proj(...c).map(f1).join(' ')).join('L') + 'Z').join('');
const land = provinces.map(p => `<path id="p${p.id}" d="${d(p)}"/>`).join('\n');

// --- graticule every 10 degrees
let grat = '';
for (let lon = 70; lon <= 140; lon += 10) { const pts = []; for (let lat = 10; lat <= 58; lat += 2) pts.push(proj(lon, lat).map(f1).join(' ')); grat += `<path d="M${pts.join('L')}"/>`; }
for (let lat = 10; lat <= 50; lat += 10) { const pts = []; for (let lon = 66; lon <= 142; lon += 2) pts.push(proj(lon, lat).map(f1).join(' ')); grat += `<path d="M${pts.join('L')}"/>`; }

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<g id="land">
${land}
</g>
<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V5" stroke="#fff" stroke-opacity=".11" stroke-width=".7"/></pattern>
<pattern id="hatchHi" width="3.500" height="3.500" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3.500" stroke="#fb9826" stroke-opacity=".6" stroke-width=".8"/></pattern>
<radialGradient id="lift" cx="62%" cy="58%" r="60%"><stop offset="0" stop-color="#143c47"/><stop offset="1" stop-color="#0d2e37"/></radialGradient>
<filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .1 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>
<g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".7" stroke-dasharray="1 6">${grat}</g>
<use xlink:href="#land" fill="#2a6a78" stroke="#2a6a78" stroke-width="4" opacity=".28" filter="url(#glow)"/>
<g fill="none" stroke="#fff" stroke-linejoin="round">
<use xlink:href="#land" stroke-width="44" stroke-opacity=".018"/>
<use xlink:href="#land" stroke-width="28" stroke-opacity=".022"/>
<use xlink:href="#land" stroke-width="14" stroke-opacity=".03"/>
</g>
<use xlink:href="#land" fill="url(#lift)" stroke="#091b20" stroke-width="1.200"/>
<use xlink:href="#land" fill="url(#hatch)"/>
<use xlink:href="#land" fill="#fff" filter="url(#grain)"/>
<use xlink:href="#land" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width=".6" stroke-linejoin="round"/>
${HIGHLIGHT.map(id => `<use xlink:href="#p${id}" fill="#fb9826" fill-opacity=".1"/><use xlink:href="#p${id}" fill="url(#hatchHi)" stroke="#fb9826" stroke-opacity=".75" stroke-width=".9" stroke-linejoin="round"/>`).join('\n')}
</svg>`;
fs.writeFileSync(path.join(root, 'assets/img/china-map.svg'), svg);

// --- markers and graticule ticks, as HTML so they use the page font
const pct = (v, t) => (v / t * 100).toFixed(2) + '%';
const dots = PLACES.map(p => {
  const [x, y] = proj(p.lon, p.lat);
  const sub = p.note || `${p.lat.toFixed(1)}°N&ensp;${p.lon.toFixed(1)}°E`;
  return `    <span class="dot${p.main ? ' dot--lg' : ''}" style="--x:${pct(x, W)};--y:${pct(y, H)}"${p.left ? ' data-left' : ''}${p.mleft ? ' data-mleft' : ''}><i>${p.name}<small>${sub}</small></i></span>`;
});
const ticks = [];
for (const lat of [20, 30, 40]) { const [, y] = proj(72, lat); ticks.push(`    <span class="tick tick--lat" style="--y:${pct(y, H)}">${lat}°N</span>`); }
for (const lon of [90, 100, 110, 120]) { const [x] = proj(lon, 16.5); ticks.push(`    <span class="tick tick--lon" style="--x:${pct(x, W)}">${lon}°E</span>`); }

const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const block = `<div class="map reveal" style="--ratio:${W} / ${H}" role="img" aria-label="Map of China showing Sleepanda bases near Hangzhou, Chengdu and Sanya">
    <img src="assets/img/china-map.svg" alt="" loading="lazy" width="${W}" height="${H}">
${ticks.join('\n')}
${dots.join('\n')}
  </div>`;
html = html.replace(/<div class="map reveal"[\s\S]*?\n  <\/div>/, block);
fs.writeFileSync(file, html);
console.log(`map ${W}x${H}, ${(svg.length / 1024).toFixed(0)} KB`);
