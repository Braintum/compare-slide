// Draws the demo images. They are original, so they carry the project's own MIT license.
import { writeFile } from 'node:fs/promises';

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`;
const gradient = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`)
    .join('')}</linearGradient>`;
/** Repeatable pseudo-random numbers, so rebuilding gives identical files. */
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function valley(night) {
  const c = night
    ? {
        sky: [
          [0, '#0b1230'],
          [0.6, '#27336b'],
          [1, '#6a5a8c'],
        ],
        far: '#2c3768',
        mid: '#1c2650',
        near: '#111936',
        lake: [
          [0, '#4d4a7c'],
          [1, '#111b40'],
        ],
        tree: '#0a1026',
        wall: '#1a2142',
        roof: '#0c1229',
        window: '#ffc95e',
        snow: '#8f9ac9',
      }
    : {
        sky: [
          [0, '#5fb4dc'],
          [0.6, '#b9e0e6'],
          [1, '#fbe9c6'],
        ],
        far: '#8fb3c4',
        mid: '#5b9188',
        near: '#3b7561',
        lake: [
          [0, '#c6e4df'],
          [1, '#4f9db0'],
        ],
        tree: '#23544a',
        wall: '#f2e3c8',
        roof: '#c2543a',
        window: '#55707a',
        snow: '#ffffff',
      };
  const next = random(11);
  let body = `<defs>${gradient('s', c.sky)}${gradient('l', c.lake)}</defs><rect width="1600" height="900" fill="url(#s)"/>`;
  if (night) {
    for (let i = 0; i < 130; i++) {
      body += `<circle cx="${(next() * 1600).toFixed()}" cy="${(next() * 420).toFixed()}" r="${(0.7 + next() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.35 + next() * 0.65).toFixed(2)}"/>`;
    }
    body += '<path d="M1190 115A58 58 0 1 1 1156 191A50 50 0 0 0 1190 115Z" fill="#fdf3d0"/>';
  } else {
    body += '<circle cx="1210" cy="170" r="66" fill="#fff3c4"/>';
    for (const [x, y, s] of [
      [260, 170, 1],
      [720, 110, 0.7],
      [1430, 270, 0.8],
    ]) {
      body += `<g fill="#fff" opacity=".85" transform="translate(${x} ${y}) scale(${s})"><ellipse rx="110" ry="26"/><ellipse cx="-30" cy="-22" rx="52" ry="34"/><ellipse cx="36" cy="-16" rx="42" ry="26"/></g>`;
    }
  }
  body += `<path fill="${c.far}" d="M0 520 210 300 330 400 560 180 760 420 900 330 1130 500 1330 290 1600 480V700H0Z"/>`;
  body += `<path fill="${c.snow}" d="m560 180-75 72 42-8 30 30 34-34 40 26Zm770 110-54 59 40-10 22 20 24-24 34 14ZM210 300l-46 48 36-8 20 18 34-18Z"/>`;
  body += `<path fill="${c.mid}" d="M0 560 260 450 480 540 740 440 1010 560 1290 450 1600 570V720H0Z"/>`;
  body += `<path fill="${c.near}" d="M0 620Q300 540 640 620T1200 600T1600 620V740H0Z"/><path fill="url(#l)" d="M0 690Q420 650 820 684T1600 670V900H0Z"/>`;
  for (let i = 0; i < 22; i++) {
    const x = next() * 1500;
    body += `<rect x="${x.toFixed()}" y="${(715 + next() * 160).toFixed()}" width="${(40 + next() * 120).toFixed()}" height="3" rx="1.5" fill="#fff" opacity="${night ? 0.13 : 0.4}"/>`;
  }
  const light = night
    ? `<path d="M1010 690h34l22 130h-78Z" fill="${c.window}" opacity=".25"/>`
    : '';
  body += `${light}<path fill="${c.wall}" d="M950 570h170v96H950Z"/><path fill="${c.roof}" d="m930 574 105-76 105 76Z"/><path fill="${c.window}" d="M972 598h36v32h-36Zm90 0h36v32h-36Z"/><path fill="${c.roof}" d="M1022 612h28v54h-28Z"/>`;
  for (let i = 0; i < 30; i++) {
    const x = i < 19 ? next() * 760 : 1200 + next() * 400;
    const h = 70 + next() * 90;
    const y = 655 + next() * 40;
    body += `<path fill="${c.tree}" d="M${x.toFixed()} ${(y - h).toFixed()}l${(h * 0.28).toFixed()} ${h.toFixed()}h-${(h * 0.56).toFixed()}Z"/>`;
  }
  return svg(1600, 900, body);
}

function room(done) {
  const wall = done ? '#d9e2d3' : '#c9bfae';
  let body = `<rect width="1200" height="800" fill="${wall}"/>`;
  if (!done) {
    body +=
      '<path fill="#b3553f" d="M0 0h330v250l-60 40-90-20-70 60-110-30Z"/><g stroke="#d8a18f" stroke-width="5">';
    for (let y = 40; y < 260; y += 40) body += `<path d="M0 ${y}h${300 - y / 3}"/>`;
    body +=
      '</g><path fill="none" stroke="#8d8373" stroke-width="4" d="m830 0 24 90-30 60 44 90-16 70M1130 420l-40 60 24 50"/>';
  }
  body += `<path fill="${done ? '#b98a5e' : '#84796a'}" d="M0 600h1200v200H0Z"/><g stroke="${done ? '#a0744c' : '#6b6154'}" stroke-width="4">`;
  for (let x = -200; x < 1500; x += 130) body += `<path d="M${x + 100} 600 ${x} 800"/>`;
  body += '</g>';
  body += `<path fill="${done ? '#fff' : '#9b907e'}" d="M430 120h340v300H430Z"/><path fill="${done ? '#a9d6e5' : '#a7b0ad'}" d="M446 136h146v268H446Zm162 0h146v268H608Z"/>`;
  if (done) {
    body +=
      '<path fill="#76a889" d="M446 340q80-60 146-10v74H446Zm162-14q70-40 146 20v58H608Z"/><path fill="#f6efe2" d="M380 100h70v340h-80Zm370 0h70l10 340h-80Z"/><path fill="#fff" d="M0 584h1200v18H0Z"/>';
    body +=
      '<ellipse cx="600" cy="720" rx="420" ry="52" fill="#e9dcc4"/><rect x="330" y="470" width="540" height="130" rx="34" fill="#2f5d62"/><rect x="300" y="530" width="600" height="120" rx="30" fill="#3b747a"/><rect x="390" y="490" width="120" height="90" rx="18" fill="#f0b45b" transform="rotate(-8 450 535)"/><path stroke="#5a3d28" stroke-width="12" d="M350 650v44M850 650v44"/>';
    body +=
      '<path fill="#d9734e" d="M1010 590h100l-14 100h-72Z"/><g fill="#4c8a5b"><ellipse cx="1060" cy="480" rx="26" ry="112"/><ellipse cx="1010" cy="510" rx="22" ry="92" transform="rotate(-28 1010 510)"/><ellipse cx="1112" cy="510" rx="22" ry="92" transform="rotate(28 1112 510)"/></g>';
    body +=
      '<path stroke="#333" stroke-width="5" d="M160 690V330"/><path fill="#f6d58b" d="M110 330 130 240h60l20 90Z"/><rect x="118" y="686" width="84" height="12" rx="6" fill="#333"/>';
  } else {
    body +=
      '<path stroke="#7a6f5e" stroke-width="7" d="m446 136 146 268M754 136 608 300"/><g fill="#6f4f33"><path d="M120 380 190 370 300 720H270Zm130-10 70 10L200 720h-30Z"/><path d="M165 480h120v14H158Z"/></g><path fill="#d8d2c4" d="M880 640h110l-10 90h-90Z"/><path fill="#8f3f2d" d="M560 690h90v34h-90Zm60 34h90v34h-90Zm-110 6h84v32h-84Z"/><path fill="#5f574b" d="m380 760 90-40 60 50Z"/>';
  }
  return svg(1200, 800, body);
}

function house(built) {
  if (!built) {
    let grid =
      '<rect width="1200" height="800" fill="#1f4e8c"/><g stroke="#3f6da8" stroke-width="1">';
    for (let x = 0; x <= 1200; x += 40) grid += `<path d="M${x} 0V800"/>`;
    for (let y = 0; y <= 800; y += 40) grid += `<path d="M0 ${y}H1200"/>`;
    return svg(
      1200,
      800,
      `${grid}</g><g fill="none" stroke="#e8f1ff" stroke-width="4"><path d="M0 640h1200M260 640V360h420v280M680 640V280h280v360M220 360 470 200l250 160ZM660 280h320v-30H660Z"/><path d="M320 430h110v100H320ZM520 430h100v210H520ZM730 340h180v110H730Zm0 160h180v90H730ZM320 480h110M375 430v100M820 340v110M820 500v90"/></g><g fill="none" stroke="#a9c8f2" stroke-width="2" stroke-dasharray="10 8"><path d="M260 690h420M680 690h280M200 360v280M1010 280v360M470 160v480"/></g><g fill="#e8f1ff" font-family="monospace" font-size="24"><text x="430" y="722">10.50 m</text><text x="780" y="722">7.00 m</text><text x="1024" y="470">9.00</text></g>`,
    );
  }
  return svg(
    1200,
    800,
    `<defs>${gradient('s', [
      [0, '#7cc3e6'],
      [1, '#e8f4ea'],
    ])}</defs><rect width="1200" height="800" fill="url(#s)"/><path fill="#a5cfa7" d="M0 560Q300 470 620 550T1200 520V800H0Z"/><path fill="#6fae6b" d="M0 640h1200v160H0Z"/><path fill="#f5efe4" d="M260 360h420v280H260Z"/><path fill="#6b4a36" d="M680 280h280v360H680Z"/><path fill="#394a57" d="M220 360 470 200l250 160Z"/><path fill="#28353f" d="M660 250h320v30H660Z"/><g fill="#bfe3ee" stroke="#28353f" stroke-width="8"><path d="M320 430h110v100H320ZM730 340h180v110H730Zm0 160h180v90H730Z"/><path d="M375 430v100M820 340v110M820 500v90"/></g><path fill="#d2693c" d="M520 430h100v210H520Z"/><circle cx="604" cy="540" r="6" fill="#fff"/><path fill="#d9cfbd" d="M510 640h120l70 160H440Z"/><path fill="#5d4530" d="M96 470h22v180H96Z"/><circle cx="107" cy="430" r="92" fill="#3f8455"/><circle cx="160" cy="480" r="56" fill="#4f9663"/><g fill="#3f8455"><circle cx="1040" cy="630" r="38"/><circle cx="1096" cy="620" r="50"/></g>`,
  );
}

await Promise.all(
  Object.entries({
    'valley-day': valley(false),
    'valley-night': valley(true),
    'room-before': room(false),
    'room-after': room(true),
    'house-plan': house(false),
    'house-built': house(true),
  }).map(([name, code]) => writeFile(`site/public/${name}.svg`, code)),
);
