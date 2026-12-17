// Generates the placeholder artwork in assets/img/. Replace any file there with a
// real photo of the same name (jpg/webp, then update the extension in index.html).
// Run: node tools/make-placeholders.js
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'assets', 'img');

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function ridge(r, w, h, base, amp, rough) {
  const n = 96, pts = [];
  const p = [r() * 9, r() * 9, r() * 9], f = [1.1 + r(), 2.6 + r() * 2, 6 + r() * 5];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = base - amp * (0.55 * Math.sin(t * f[0] * Math.PI + p[0]) + 0.3 * Math.sin(t * f[1] * Math.PI + p[1])
      + rough * 0.15 * Math.sin(t * f[2] * Math.PI + p[2])) - amp * rough * 0.12 * (r() - 0.5);
    pts.push(`${(t * w).toFixed(1)},${y.toFixed(1)}`);
  }
  return `M0,${h} L${pts.join(' L')} L${w},${h} Z`;
}

function pagoda(x, y, s, fill) {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const w = (46 - i * 7) * s, top = y - (i + 1) * 22 * s, bw = w * 0.52;
    d += `M${x - w},${top + 22 * s} Q${x - w * 0.55},${top + 19 * s} ${x - bw},${top + 12 * s} L${x + bw},${top + 12 * s} Q${x + w * 0.55},${top + 19 * s} ${x + w},${top + 22 * s} Z`;
    d += `M${x - bw * 0.8},${top + 12 * s} L${x - bw * 0.8},${top} L${x + bw * 0.8},${top} L${x + bw * 0.8},${top + 12 * s} Z`;
  }
  d += `M${x - 1.5 * s},${y - 110 * s} L${x},${y - 140 * s} L${x + 1.5 * s},${y - 110 * s} Z`;
  return `<path d="${d}" fill="${fill}"/>`;
}

function scene(name, w, h, pal, seed, o = {}) {
  const r = rng(seed), L = pal.layers, hz = o.horizon ?? 0.46;
  let body = '';
  L.forEach((c, i) => {
    const t = i / (L.length - 1);
    const base = h * (hz + t * (0.92 - hz)), amp = h * (0.16 - t * 0.07);
    body += `<path d="${ridge(r, w, h, base, amp, 1 - t * 0.5)}" fill="${c}"/>`;
    if (o.pagoda === i) body += pagoda(w * (o.px ?? 0.68), base - amp * 0.2, h / 900, c);
    if (i < L.length - 1) body += `<rect y="${(base - amp * 0.2).toFixed(0)}" width="${w}" height="${(h * 0.2).toFixed(0)}" fill="url(#fog)" opacity="${(0.55 - t * 0.25).toFixed(2)}"/>`;
  });
  const sx = (o.sunX ?? 0.7) * 100, sy = (o.sunY ?? 0.3) * 100;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${pal.sky.map((c, i) => `<stop offset="${(i / (pal.sky.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>
<radialGradient id="sun" cx="${sx}%" cy="${sy}%" r="55%"><stop offset="0" stop-color="${pal.sun}" stop-opacity=".85"/><stop offset=".12" stop-color="${pal.sun}" stop-opacity=".4"/><stop offset="1" stop-color="${pal.sun}" stop-opacity="0"/></radialGradient>
<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.fog}" stop-opacity="0"/><stop offset=".5" stop-color="${pal.fog}" stop-opacity=".55"/><stop offset="1" stop-color="${pal.fog}" stop-opacity="0"/></linearGradient>
<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#sky)"/><rect width="${w}" height="${h}" fill="url(#sun)"/>
${body}
<rect width="${w}" height="${h}" filter="url(#g)"/>
</svg>`;
  fs.writeFileSync(path.join(out, name + '.svg'), svg);
}

const P = {
  amber: { sky: ['#2c6a80', '#7fa3a3', '#e3b27a', '#f0b262'], sun: '#ffe2b0', fog: '#f6d3a0', layers: ['#b9a184', '#a97c4b', '#8f5a27', '#70411a', '#4b2a12', '#2a180c'] },
  dawn:  { sky: ['#5d6f8f', '#c99aa6', '#f1b9a4', '#f6d2b4'], sun: '#fff0dc', fog: '#f5cfc4', layers: ['#b79aa6', '#8f7f8c', '#5c6a6c', '#3a5052', '#213a3d', '#12262a'] },
  jade:  { sky: ['#9fb9b1', '#c9d6c3', '#e6e2c8'], sun: '#fffbe6', fog: '#e7efe0', layers: ['#9db3a4', '#739580', '#4d7862', '#315c4a', '#1c4236', '#0e2a24'] },
  ink:   { sky: ['#0d2e37', '#255561', '#6f9a9c', '#c5d1c2'], sun: '#f2f3df', fog: '#bcd0cc', layers: ['#5f8a8e', '#3f6c73', '#27525b', '#173d46', '#0d2e37', '#091b20'] },
  dusk:  { sky: ['#1a2f45', '#5a4a63', '#c26f4f', '#fb9826'], sun: '#ffc978', fog: '#e69a62', layers: ['#7a5560', '#5a3f4f', '#3e2f42', '#2a2335', '#191a28', '#0d111c'] },
  gold:  { sky: ['#6a5a3a', '#b98f4c', '#e9bf74', '#f5dca6'], sun: '#fff4d0', fog: '#f3d9a2', layers: ['#b3935b', '#8c7443', '#665a34', '#444427', '#2a301d', '#151c14'] },
  clay:  { sky: ['#3f5560', '#9a9a92', '#d9b89a'], sun: '#ffe9cf', fog: '#e4cdb6', layers: ['#a48f80', '#86705f', '#684f40', '#4c3529', '#33221a', '#1c120e'] },
};

scene('hero', 2000, 1280, P.amber, 7, { pagoda: 2, px: 0.72, sunX: 0.62, sunY: 0.34, horizon: 0.4 });
scene('program-sleep', 900, 990, P.ink, 21, { sunX: 0.3, sunY: 0.25 });
scene('program-qi', 900, 990, P.jade, 34, { pagoda: 3, px: 0.4 });
scene('program-longevity', 900, 990, P.dusk, 55, { sunX: 0.5, sunY: 0.52 });
scene('about', 1400, 1140, P.dawn, 89, { pagoda: 3, px: 0.5, sunX: 0.4, sunY: 0.2 });
scene('journey-hangzhou', 900, 960, P.jade, 144, { pagoda: 2, px: 0.62 });
scene('journey-huangshan', 900, 960, P.ink, 233, { sunX: 0.75, sunY: 0.2, horizon: 0.3 });
scene('journey-yunnan', 900, 960, P.gold, 377, { sunX: 0.3, sunY: 0.4 });
scene('journey-wudang', 900, 960, P.dawn, 610, { pagoda: 2, px: 0.35, horizon: 0.36 });
scene('journey-chengdu', 900, 960, P.clay, 987, { pagoda: 3, px: 0.7 });
scene('journey-hainan', 900, 960, P.dusk, 1597, { sunX: 0.6, sunY: 0.5, horizon: 0.55 });
scene('combine', 2000, 1500, P.gold, 2584, { pagoda: 4, px: 0.64, sunX: 0.35, sunY: 0.3, horizon: 0.38 });
scene('practitioner-1', 700, 730, P.clay, 11, { sunX: 0.5, sunY: 0.3 });
scene('practitioner-2', 700, 730, P.jade, 12, { sunX: 0.3, sunY: 0.3 });
scene('practitioner-3', 700, 730, P.ink, 13, { sunX: 0.7, sunY: 0.3 });
scene('practitioner-4', 700, 730, P.dawn, 14, { sunX: 0.5, sunY: 0.25 });
scene('footer', 2000, 500, P.ink, 4181, { pagoda: 3, px: 0.3, sunX: 0.8, sunY: 0.3, horizon: 0.3 });
console.log('placeholders written to', out);
