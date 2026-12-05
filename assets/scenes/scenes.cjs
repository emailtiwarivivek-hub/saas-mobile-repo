// Warm Geometry: one flat scene per business type, written as SVG.
const fs = require('fs');
const out = process.argv[2];
const W = 1200, H = 400;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

const cloud = (x, y, s, o = 1, fill = '#ffffff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" opacity="${o}">
  <rect x="-62" y="-6" width="124" height="30" rx="15"/><circle cx="-26" cy="-4" r="22"/><circle cx="8" cy="-14" r="30"/><circle cx="38" cy="0" r="18"/></g>`;
let clip = 0;
const balloon = (x, y, s, c1, c2, rope) => {
  const id = 'b' + clip++;
  const env = 'M -40 0 A 40 40 0 1 1 40 0 C 40 24 13 42 8 56 L -8 56 C -13 42 -40 24 -40 0 Z';
  return `<g transform="translate(${x} ${y}) scale(${s})">
  <clipPath id="${id}"><path d="${env}"/></clipPath>
  <path d="${env}" fill="${c1}"/>
  <g clip-path="url(#${id})" fill="${c2}"><rect x="-24" y="-50" width="14" height="120"/><rect x="10" y="-50" width="14" height="120"/></g>
  <path d="M -7 56 L -6 68 M 7 56 L 6 68" stroke="${rope}" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="-9" y="67" width="18" height="13" rx="3" fill="${rope}"/></g>`;
};
const hills = (back, front) => `<path d="M0 300 Q 180 236 400 284 T 820 276 T 1200 262 V400 H0 Z" fill="${back}"/>
  <path d="M0 344 Q 300 304 620 332 T 1200 324 V400 H0 Z" fill="${front}"/>`;
const windows = (x0, y0, cols, rows, dx, dy, w, h, fill, o = 1) => {
  let s = '';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += `<rect x="${x0 + i * dx}" y="${y0 + j * dy}" width="${w}" height="${h}" rx="4" fill="${fill}" opacity="${o}"/>`;
  return s;
};

const worlds = {
  food: { accent: '#c2410c', deep: '#7c2d12', tint: '#ffedd5', objects: (p) => `
    <rect x="132" y="286" width="48" height="54" rx="12" fill="${p.accent}"/><rect x="128" y="276" width="56" height="16" rx="6" fill="${p.deep}"/>
    <rect x="584" y="150" width="36" height="18" rx="6" fill="${p.deep}"/>
    <rect x="588" y="162" width="28" height="50" rx="8" fill="${p.accent}"/>
    <rect x="570" y="200" width="64" height="140" rx="18" fill="${p.accent}"/>
    <rect x="570" y="246" width="64" height="40" fill="#ffffff" opacity="0.9"/>
    <path d="M 690 214 q 12 -16 0 -32 M 716 210 q 12 -16 0 -32 M 742 214 q 12 -16 0 -32" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="776" cy="282" r="20" fill="none" stroke="${p.deep}" stroke-width="10"/>
    <path d="M 676 236 H 776 V 300 a 26 26 0 0 1 -26 26 H 702 a 26 26 0 0 1 -26 -26 Z" fill="${p.deep}"/>
    <rect x="660" y="326" width="132" height="14" rx="7" fill="${p.deep}"/>
    <path d="M 840 330 A 64 64 0 0 1 968 330 Z" fill="${p.accent}"/>
    <circle cx="904" cy="258" r="9" fill="${p.deep}"/>
    <rect x="826" y="326" width="156" height="14" rx="7" fill="${p.deep}"/>` },
  hotel: { accent: '#166534', deep: '#14532d', tint: '#dcfce7', objects: (p) => `
    <rect x="128" y="288" width="72" height="52" rx="12" fill="${p.accent}"/><path d="M 150 288 v -12 h 28 v 12" stroke="${p.deep}" stroke-width="7" fill="none" stroke-linejoin="round"/>
    <rect x="550" y="156" width="230" height="20" rx="8" fill="${p.accent}"/>
    <rect x="562" y="172" width="206" height="168" fill="${p.deep}"/>
    ${windows(584, 192, 4, 3, 46, 38, 24, 24, p.tint, 0.92)}
    <path d="M 646 340 v -26 a 19 19 0 0 1 38 0 v 26 Z" fill="${p.accent}"/>
    <rect x="796" y="228" width="112" height="112" fill="${p.accent}"/>
    ${windows(814, 246, 3, 2, 30, 38, 18, 22, '#ffffff', 0.85)}
    <path d="M 1000 340 C 996 290 1004 250 1018 214" stroke="${p.deep}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <g fill="${p.accent}"><ellipse cx="986" cy="210" rx="44" ry="13" transform="rotate(-18 986 210)"/><ellipse cx="1052" cy="206" rx="44" ry="13" transform="rotate(16 1052 206)"/>
    <ellipse cx="1012" cy="186" rx="40" ry="12" transform="rotate(-70 1012 186)"/><ellipse cx="1040" cy="190" rx="38" ry="12" transform="rotate(62 1040 190)"/></g>` },
  gym: { accent: '#ea580c', deep: '#7c2d12', tint: '#141414', dark: true, objects: (p) => `
    <rect x="140" y="250" width="40" height="90" rx="12" fill="${p.accent}"/><rect x="146" y="236" width="28" height="18" rx="6" fill="#f2f2f2"/>
    <rect x="600" y="300" width="230" height="14" rx="7" fill="#d9d9d9"/>
    <rect x="618" y="258" width="30" height="98" rx="9" fill="${p.accent}"/><rect x="652" y="274" width="22" height="66" rx="7" fill="${mix(p.accent, '#ffffff', 0.3)}"/>
    <rect x="782" y="258" width="30" height="98" rx="9" fill="${p.accent}"/><rect x="756" y="274" width="22" height="66" rx="7" fill="${mix(p.accent, '#ffffff', 0.3)}"/>
    <path d="M 904 268 a 30 30 0 0 1 60 0" stroke="#f2f2f2" stroke-width="14" fill="none" stroke-linecap="round"/>
    <circle cx="934" cy="298" r="44" fill="#f2f2f2"/><rect x="900" y="330" width="68" height="12" rx="6" fill="#f2f2f2"/>` },
  school: { accent: '#1d4ed8', deep: '#1e3a8a', tint: '#dbeafe', objects: (p) => `
    <circle cx="160" cy="306" r="30" fill="${p.accent}"/><path d="M 160 278 q 6 -16 20 -18" stroke="${p.deep}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <rect x="556" y="300" width="214" height="40" rx="9" fill="${p.accent}"/>
    <rect x="572" y="262" width="184" height="38" rx="9" fill="${p.deep}"/>
    <rect x="588" y="226" width="156" height="36" rx="9" fill="${mix(p.tint, p.accent, 0.45)}"/>
    <path d="M 586 320 H 740 M 600 281 H 730 M 614 244 H 716" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
    <g transform="rotate(-28 836 270)"><rect x="806" y="214" width="26" height="110" rx="4" fill="#fcd277"/><rect x="806" y="206" width="26" height="16" rx="4" fill="${p.accent}"/>
    <path d="M 806 324 L 819 352 L 832 324 Z" fill="#f4dcc0"/><path d="M 814 341 L 819 352 L 824 341 Z" fill="${p.deep}"/></g>
    <path d="M 920 340 v -18 M 890 340 h 60" stroke="${p.deep}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="920" cy="266" r="52" fill="${p.accent}"/>
    <g stroke="${p.tint}" stroke-width="5" fill="none" opacity="0.9"><ellipse cx="920" cy="266" rx="22" ry="52"/><path d="M 868 266 H 972 M 876 240 H 964 M 876 292 H 964"/></g>
    <path d="M 856 266 a 64 64 0 0 0 128 0" stroke="${p.deep}" stroke-width="8" fill="none" stroke-linecap="round"/>` },
  hospital: { accent: '#0f766e', deep: '#134e4a', tint: '#ccfbf1', objects: (p) => `
    <path d="M 160 322 v -26" stroke="${p.deep}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="146" cy="290" rx="22" ry="11" transform="rotate(-35 146 290)" fill="${p.accent}"/><ellipse cx="176" cy="296" rx="22" ry="11" transform="rotate(35 176 296)" fill="${p.accent}"/>
    <rect x="128" y="320" width="64" height="20" rx="8" fill="${p.deep}"/>
    <rect x="552" y="160" width="236" height="22" rx="8" fill="${p.deep}"/>
    <rect x="564" y="178" width="212" height="162" fill="#ffffff"/>
    <circle cx="670" cy="216" r="26" fill="${p.accent}"/><rect x="664" y="200" width="12" height="32" rx="3" fill="#ffffff"/><rect x="654" y="210" width="32" height="12" rx="3" fill="#ffffff"/>
    ${windows(584, 246, 4, 2, 46, 28, 26, 18, p.tint)}
    <rect x="652" y="306" width="36" height="34" rx="6" fill="${p.accent}"/>
    <g transform="rotate(-32 870 284)"><path d="M 836 262 h 34 v 44 h -34 a 22 22 0 0 1 0 -44 Z" fill="${p.accent}"/><path d="M 870 262 h 34 a 22 22 0 0 1 0 44 h -34 Z" fill="#ffffff"/></g>
    <path d="M 984 334 C 940 300 930 270 950 252 C 966 238 984 246 984 262 C 984 246 1002 238 1018 252 C 1038 270 1028 300 984 334 Z" fill="${p.accent}"/>` },
  logistics: { accent: '#4f46e5', deep: '#312e81', tint: '#e0e7ff', objects: (p) => `
    <path d="M 120 330 C 220 280 300 330 400 300 S 500 250 540 270" stroke="${p.deep}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round" fill="none"/>
    <path d="M 120 314 a 16 16 0 1 1 0.1 0 Z" fill="${p.accent}"/><path d="M 108 318 L 120 340 L 132 318 Z" fill="${p.accent}"/><circle cx="120" cy="300" r="6" fill="#ffffff"/>
    <rect x="560" y="236" width="200" height="88" rx="14" fill="${p.accent}"/>
    <path d="M 760 254 h 44 l 30 34 v 36 h -74 Z" fill="${p.deep}"/><path d="M 772 264 h 28 l 20 24 h -48 Z" fill="${p.tint}"/>
    <rect x="580" y="270" width="160" height="10" rx="5" fill="#ffffff" opacity="0.9"/>
    <circle cx="612" cy="328" r="22" fill="${p.deep}"/><circle cx="612" cy="328" r="8" fill="${p.tint}"/>
    <circle cx="786" cy="328" r="22" fill="${p.deep}"/><circle cx="786" cy="328" r="8" fill="${p.tint}"/>
    <rect x="884" y="280" width="84" height="60" rx="6" fill="${mix(p.tint, p.accent, 0.4)}"/><path d="M 926 280 v 22" stroke="${p.deep}" stroke-width="6"/>
    <rect x="898" y="230" width="62" height="50" rx="6" fill="${mix(p.tint, p.accent, 0.6)}"/><path d="M 929 230 v 18" stroke="${p.deep}" stroke-width="6"/>` },
};

for (const [name, w] of Object.entries(worlds)) {
  const sky = w.dark ? w.tint : mix(w.tint, '#ffffff', 0.35);
  const back = w.dark ? '#1f1f1f' : mix(w.tint, w.accent, 0.16);
  const front = w.dark ? '#292929' : mix(w.tint, w.accent, 0.28);
  const sun = w.dark ? w.accent : '#fcd277';
  const cl = w.dark ? 0.12 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${sky}"/>
  <circle cx="1010" cy="118" r="66" fill="${sun}" opacity="${w.dark ? 0.9 : 1}"/>
  ${cloud(250, 96, 1.1, cl)}${cloud(760, 70, 0.7, cl)}${cloud(1110, 196, 0.85, cl)}${cloud(430, 176, 0.55, cl)}
  ${balloon(380, 66, 0.9, w.accent, w.dark ? '#f2f2f2' : '#ffffff', w.deep === '#7c2d12' && w.dark ? '#f2f2f2' : w.deep)}
  ${hills(back, front)}
  ${w.objects(w)}
</svg>`;
  fs.writeFileSync(`${out}/${name}.svg`, svg);
}
console.log('wrote', Object.keys(worlds).join(', '));


