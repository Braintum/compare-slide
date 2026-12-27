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
    body +=
      '<path d="M1190 115A58 58 0 1 1 1156 191A50 50 0 0 0 1190 115Z" fill="#fdf3d0" transform="translate(81.5 220.5) scale(.85)"/>';
  } else {
    body += '<circle cx="1110" cy="365" r="54" fill="#fff3c4"/>';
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

/** A country lane with one big tree, in summer or winter. */
function season(winter) {
  const c = winter
    ? {
        top: '#a9bed0',
        low: '#e9eef2',
        far: '#d5dfe8',
        mid: '#eaf0f5',
        near: '#f8fbfd',
        lane: '#ccd8e2',
        post: '#6b5a4c',
        bark: '#5b4a3f',
        wall: '#c9836a',
        roof: '#fbfdff',
      }
    : {
        top: '#74bfe4',
        low: '#e6f4e6',
        far: '#9cc79c',
        mid: '#7bb56c',
        near: '#5b9f55',
        lane: '#e2cfa3',
        post: '#8a6a4b',
        bark: '#6b4c35',
        wall: '#d9785a',
        roof: '#7d3b2e',
      };
  let body = `<defs>${gradient('s', [
    [0, c.top],
    [1, c.low],
  ])}</defs><rect width="1200" height="800" fill="url(#s)"/><path fill="${c.far}" d="M0 430Q260 320 560 410T1200 360V800H0Z"/><path fill="${c.mid}" d="M0 500Q380 430 760 490T1200 460V800H0Z"/>`;
  body += `<path fill="${c.wall}" d="M200 390h130v84H200Z"/><path fill="${c.roof}" d="m184 394 81-58 81 58Z"/><path fill="#fff4d6" d="M224 416h26v26h-26Zm56 0h26v26h-26Z"/>`;
  body += `<path fill="${c.near}" d="M0 590Q420 520 1200 570V800H0Z"/><path fill="${c.lane}" d="M470 800Q560 660 420 590T330 500h26Q440 540 500 590T760 800Z"/>`;
  for (let x = 30; x < 420; x += 90)
    body += `<path fill="${c.post}" d="M${x} ${640 - x / 14}h12v76h-12Z"/>`;
  body += `<path stroke="${c.post}" stroke-width="8" d="M0 664 410 634M0 692 410 662"/>`;
  body += `<g fill="none" stroke="${c.bark}" stroke-linecap="round"><path stroke-width="44" d="M860 670Q872 540 862 430"/><path stroke-width="22" d="M864 470Q800 400 760 330M864 450Q930 380 970 310M862 440Q860 340 880 230"/><path stroke-width="10" d="M800 396Q740 380 700 390M776 350Q770 290 730 250M926 380Q990 370 1030 380M950 340Q950 280 990 230M872 330Q820 280 820 210M876 300Q920 250 920 190"/></g>`;
  if (winter) {
    const next = random(11);
    body +=
      '<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M700 382q50-8 96 6M722 244q40 40 50 90M1030 372q-50-8-100 2M984 224q-36 50-40 106"/></g><ellipse cx="864" cy="678" rx="120" ry="16" fill="#fff"/><g fill="#fff">';
    for (let i = 0; i < 130; i++)
      body += `<circle cx="${Math.round(next() * 1200)}" cy="${Math.round(next() * 760)}" r="${(1.5 + next() * 4).toFixed(1)}"/>`;
    body += '</g>';
  } else {
    body +=
      '<g fill="#3f8a4d"><circle cx="760" cy="330" r="112"/><circle cx="970" cy="320" r="118"/><circle cx="868" cy="230" r="132"/></g><g fill="#55a35c"><circle cx="800" cy="250" r="78"/><circle cx="930" cy="250" r="70"/><circle cx="880" cy="350" r="96"/></g><ellipse cx="864" cy="680" rx="190" ry="20" fill="#4b8a47"/><g fill="#fff3b8"><circle cx="560" cy="650" r="7"/><circle cx="640" cy="690" r="6"/><circle cx="1040" cy="650" r="7"/><circle cx="1100" cy="710" r="8"/><circle cx="160" cy="750" r="8"/></g>';
  }
  return svg(1200, 800, body);
}

/** An armchair, with or without its surroundings. */
function product(cutout) {
  const chair =
    '<path stroke="#6b4630" stroke-width="22" stroke-linecap="round" d="M452 640 430 720M748 640l22 80"/><rect x="430" y="210" width="340" height="360" rx="90" fill="#d9603f"/><rect x="466" y="250" width="268" height="260" rx="60" fill="#e67653"/><rect x="380" y="400" width="110" height="250" rx="52" fill="#c4512f"/><rect x="710" y="400" width="110" height="250" rx="52" fill="#c4512f"/><rect x="462" y="470" width="276" height="110" rx="36" fill="#ee8a67"/><rect x="450" y="560" width="300" height="90" rx="26" fill="#c4512f"/><g fill="#c4512f"><circle cx="540" cy="340" r="8"/><circle cx="600" cy="340" r="8"/><circle cx="660" cy="340" r="8"/></g>';
  if (cutout) return svg(1200, 800, chair);
  return svg(
    1200,
    800,
    `<rect width="1200" height="800" fill="#93a79b"/><path fill="#a37c56" d="M0 610h1200v190H0Z"/><path fill="#7d9186" d="M0 596h1200v16H0Z"/><g fill="#6f543c"><path d="M60 130h260v18H60Zm0 170h260v18H60Z"/><path d="M880 60h210v270H880Z"/></g><path fill="#e8dcc0" d="M896 76h178v238H896Z"/><path fill="#4f7f8a" d="M896 220q90-70 178 0v94H896Z"/><g><path fill="#c9553d" d="M80 50h26v80H80Z"/><path fill="#e9c46a" d="M108 40h30v90h-30Z"/><path fill="#3f6b78" d="M142 60h24v70h-24Zm90-14h34v84h-34Z"/><path fill="#efe6d2" d="M90 226h70v74H90Z"/><path fill="#446b4f" d="M200 200q60-20 74 40l-20 60h-50Z"/></g><path stroke="#39423d" stroke-width="10" d="M1000 660V440"/><path fill="#f2d48a" d="M930 440 960 350h80l30 90Z"/><path fill="#c9b18c" d="M90 520h190v180H90Z"/><path stroke="#9c855f" stroke-width="8" d="M90 580h190M90 640h190"/><ellipse cx="600" cy="724" rx="280" ry="22" fill="#7d5c3d"/>${chair}`,
  );
}

const font = 'font-family="system-ui, sans-serif"';

/** A shop page as a wireframe and as a finished design. */
function shop(design) {
  const plant = (x, y, pot) =>
    `<g transform="translate(${x} ${y})"><path fill="${pot}" d="M-46 50h92l-14 84h-64Z"/><g fill="#3f8455"><ellipse cy="-20" rx="20" ry="76"/><ellipse cx="-34" cy="4" rx="17" ry="62" transform="rotate(-32 -34 4)"/><ellipse cx="34" cy="4" rx="17" ry="62" transform="rotate(32 34 4)"/></g></g>`;
  if (!design) {
    const box = (x, y, w, h, cross = true) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>${cross ? `<path d="M${x} ${y}l${w} ${h}M${x + w} ${y}l${-w} ${h}"/>` : ''}`;
    let body =
      '<rect width="1200" height="800" fill="#fff"/><g fill="none" stroke="#8b94a3" stroke-width="3">';
    body += box(60, 36, 120, 36) + box(700, 130, 440, 300) + box(60, 340, 170, 52, false);
    for (const x of [60, 430, 800]) body += box(x, 480, 340, 210);
    body += '</g><g fill="#c9ced7">';
    for (const x of [860, 950, 1040]) body += `<rect x="${x}" y="46" width="70" height="14"/>`;
    body +=
      '<rect x="60" y="150" width="500" height="44"/><rect x="60" y="210" width="380" height="44"/><rect x="60" y="280" width="460" height="12"/><rect x="60" y="304" width="400" height="12"/>';
    for (const x of [60, 430, 800])
      body += `<rect x="${x}" y="710" width="180" height="16"/><rect x="${x}" y="738" width="90" height="14"/>`;
    return svg(1200, 800, `${body}</g>`);
  }
  let body = `<rect width="1200" height="800" fill="#f3f7ee"/><g ${font} fill="#1f3d2b"><text x="60" y="66" font-size="30" font-weight="800">Fernhouse</text><g font-size="18"><text x="860" y="60">Plants</text><text x="950" y="60">Pots</text><text x="1040" y="60">Care</text></g><g font-size="54" font-weight="800"><text x="60" y="194">A green corner</text><text x="60" y="254">for every room</text></g><g font-size="20" fill="#557060"><text x="60" y="294">Plants that forgive a forgotten</text><text x="60" y="320">watering, delivered potted.</text></g></g><rect x="60" y="340" width="170" height="52" rx="26" fill="#1f6b43"/><text x="145" y="373" ${font} font-size="19" font-weight="700" fill="#fff" text-anchor="middle">Shop plants</text>`;
  body += `<rect x="700" y="130" width="440" height="300" rx="28" fill="#f7c873"/><path fill="#eeb04a" d="M700 340h440v62a28 28 0 0 1-28 28H728a28 28 0 0 1-28-28Z"/>${plant(820, 230, '#d9603f')}${plant(1010, 230, '#fff')}`;
  for (const [x, back, pot, name, price] of [
    [60, '#d5e8d2', '#d9603f', 'Snake plant', '€24'],
    [430, '#f6d9cc', '#3b747a', 'Peace lily', '€19'],
    [800, '#d3e4ee', '#f0b45b', 'Rubber plant', '€32'],
  ])
    body += `<rect x="${x}" y="480" width="340" height="210" rx="20" fill="${back}"/><g transform="translate(${x + 170} 566) scale(.8)">${plant(0, 0, pot)}</g><g ${font} fill="#1f3d2b"><text x="${x}" y="726" font-size="20" font-weight="700">${name}</text><text x="${x}" y="752" font-size="18">${price}</text></g>`;
  return svg(1200, 800, body);
}

/** A small dashboard in two themes. */
function app(dark) {
  const c = dark
    ? {
        page: '#0e1530',
        side: '#0a1026',
        card: '#1a2347',
        text: '#edf1ff',
        soft: '#8f9cc9',
        line: '#2b3767',
        main: '#ffbe4f',
        second: '#6f8bff',
      }
    : {
        page: '#eef3f8',
        side: '#fff',
        card: '#fff',
        text: '#17233f',
        soft: '#66738f',
        line: '#dde5ee',
        main: '#1f7a83',
        second: '#f0a03c',
      };
  let body = `<rect width="1200" height="800" fill="${c.page}"/><path fill="${c.side}" d="M0 0h230v800H0Z"/><g ${font}><circle cx="52" cy="58" r="16" fill="${c.main}"/><text x="80" y="66" font-size="24" font-weight="800" fill="${c.text}">Wayfare</text>`;
  ['Overview', 'Trips', 'Bookings', 'Budget', 'Settings'].forEach((name, i) => {
    const y = 140 + i * 56;
    if (!i) body += `<rect x="20" y="${y - 28}" width="190" height="44" rx="10" fill="${c.line}"/>`;
    body += `<text x="44" y="${y}" font-size="19" font-weight="${i ? 500 : 700}" fill="${i ? c.soft : c.text}">${name}</text>`;
  });
  body += `<text x="270" y="78" font-size="34" font-weight="800" fill="${c.text}">Your year in travel</text>`;
  [
    ['Trips', '14'],
    ['Nights away', '52'],
    ['Countries', '9'],
  ].forEach(([name, value], i) => {
    const x = 270 + i * 300;
    body += `<rect x="${x}" y="112" width="280" height="130" rx="18" fill="${c.card}"/><text x="${x + 24}" y="152" font-size="18" fill="${c.soft}">${name}</text><text x="${x + 24}" y="212" font-size="46" font-weight="800" fill="${c.text}">${value}</text>`;
  });
  body += `<rect x="270" y="264" width="580" height="490" rx="18" fill="${c.card}"/><text x="294" y="308" font-size="20" font-weight="700" fill="${c.text}">Kilometers per month</text>`;
  for (let i = 0; i < 5; i++)
    body += `<path stroke="${c.line}" stroke-width="2" d="M294 ${360 + i * 80}h532"/>`;
  [120, 60, 170, 210, 140, 280, 310, 250, 190, 90, 60, 150].forEach((h, i) => {
    body += `<rect x="${302 + i * 44}" y="${680 - h}" width="28" height="${h}" rx="6" fill="${i === 6 ? c.second : c.main}"/><text x="${316 + i * 44}" y="712" font-size="15" text-anchor="middle" fill="${c.soft}">${'JFMAMJJASOND'[i]}</text>`;
  });
  body += `<rect x="870" y="264" width="280" height="490" rx="18" fill="${c.card}"/><text x="894" y="308" font-size="20" font-weight="700" fill="${c.text}">Next up</text>`;
  [
    ['Lisbon', '12 May'],
    ['Oslo', '3 June'],
    ['Kyoto', '21 July'],
    ['Tartu', '9 August'],
  ].forEach(([name, date], i) => {
    const y = 336 + i * 100;
    body += `<rect x="894" y="${y}" width="64" height="64" rx="14" fill="${i % 2 ? c.second : c.main}"/><path fill="${c.card}" opacity=".85" d="m${904} ${y + 50} 18-28 12 16 8-10 14 22Z"/><text x="976" y="${y + 28}" font-size="19" font-weight="700" fill="${c.text}">${name}</text><text x="976" y="${y + 54}" font-size="17" fill="${c.soft}">${date}</text>`;
  });
  return svg(1200, 800, `${body}</g>`);
}

await Promise.all(
  Object.entries({
    'valley-day': valley(false),
    'valley-night': valley(true),
    'room-before': room(false),
    'room-after': room(true),
    'house-plan': house(false),
    'house-built': house(true),
    'season-summer': season(false),
    'season-winter': season(true),
    'product-scene': product(false),
    'product-cutout': product(true),
    'shop-wireframe': shop(false),
    'shop-design': shop(true),
    'app-light': app(false),
    'app-dark': app(true),
  }).map(([name, code]) => writeFile(`site/public/${name}.svg`, code)),
);
