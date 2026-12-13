
  /* ================= SCENES =================
     scene(kind, { night }) -> full-bleed <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
     Three layers: g.far (sky or wall), g.mid (hills, trees, furniture: pale, no outlines), g.near (the play plane,
     from y 640 down). The lower middle (x 240..1360, y 660..960) is kept calm for game objects. Scenery has no ink
     outline, so anything with an outline reads as touchable. Clouds carry class "drift" for an optional slow drift. */
  let SID = 0;
  const sky = (top = '#bfe6ff', bot = '#e6f5ff', h = 1000) => { const id = 'wwsky' + (++SID); return html`<defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${top}/><stop offset="1" stop-color=${bot}/></linearGradient></defs><rect width="1600" height=${h} fill=${`url(#${id})`}/>`; };
  const cloudS = (x, y, k = 1, op = 0.92) => html`<g class="drift" transform=${tr(x, y, k)} fill="#fff" opacity=${op}><ellipse cx="0" cy="0" rx="96" ry="30"/><circle cx="-44" cy="-14" r="34"/><circle cx="6" cy="-34" r="44"/><circle cx="52" cy="-12" r="30"/></g>`;
  const treeS = (x, y, k = 1, c = '#a7dc8f', c2 = '#bde8a8', tk = '#dcbc98') => html`<g transform=${tr(x, y, k)}><rect x="-13" y="-30" width="26" height="110" rx="10" fill=${tk}/><circle cx="0" cy="-86" r="70" fill=${c}/><circle cx="-56" cy="-44" r="50" fill=${c}/><circle cx="58" cy="-46" r="52" fill=${c}/><circle cx="-24" cy="-118" r="30" fill=${c2}/><circle cx="-62" cy="-62" r="18" fill=${c2}/></g>`;
  const bushS = (x, y, k = 1, c = '#a7dc8f', c2 = '#bde8a8') => html`<g transform=${tr(x, y, k)}><circle cx="-46" cy="-24" r="40" fill=${c}/><circle cx="10" cy="-44" r="52" fill=${c}/><circle cx="62" cy="-22" r="38" fill=${c}/><rect x="-86" y="-24" width="186" height="26" rx="13" fill=${c}/><circle cx="-6" cy="-70" r="18" fill=${c2}/></g>`;
  const tufts = (pts, c = '#8fcf72') => html`<g stroke=${c} stroke-width="7" stroke-linecap="round" fill="none">${pts.map(([x, y, k = 1]) => html`<path d=${`M${x - 14 * k} ${y}l${6 * k} ${-22 * k}M${x} ${y}v${-28 * k}M${x + 14 * k} ${y}l${-6 * k} ${-22 * k}`}/>`)}</g>`;
  const blooms = (pts) => pts.map(([x, y, c]) => html`<g><circle cx=${x} cy=${y} r="10" fill=${c}/><circle cx=${x} cy=${y} r="4.5" fill="#fff6c8"/></g>`);
  const hills = (y, amp, c, ph = 0) => html`<path d=${`M0 ${y}C${260 + ph} ${y - amp} ${520 + ph} ${y - amp} ${800} ${y - amp * 0.2}S${1340 - ph} ${y + amp * 0.6} 1600 ${y - amp * 0.5}V1000H0Z`} fill=${c}/>`;
  const svgScene = (kind, body) => html`<svg class=${'scene scene-' + kind} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">${body}</svg>`;
  const SCN = {};

  SCN.meadow = () => html`
    <g class="far">${sky()}<circle cx="1330" cy="170" r="74" fill="#fff6c4"/><circle cx="1330" cy="170" r="112" fill="#fff6c4" opacity=".35"/>
      ${cloudS(270, 190, 1)}${cloudS(860, 130, 0.8)}${cloudS(1120, 300, 0.55)}</g>
    <g class="mid">${hills(560, 120, '#d8f0c6', 40)}
      ${treeS(640, 520, 0.42, '#bfe6a9', '#d0efbf')}${treeS(720, 532, 0.34, '#bfe6a9', '#d0efbf')}${bushS(980, 556, 0.42, '#c6e9b1', '#d6f0c6')}
      ${treeS(150, 600, 0.95)}${treeS(1470, 590, 1.1)}${bushS(330, 640, 0.7)}${bushS(1270, 650, 0.75)}
      ${hills(650, 60, '#c4eaae', -60)}</g>
    <g class="near"><path d="M0 700Q420 640 820 676T1600 668V1000H0Z" fill="#b2e296"/><path d="M0 860Q500 820 1000 850T1600 836V1000H0Z" fill="#a3dc86"/>
      ${tufts([[70, 900], [190, 950], [1420, 930], [1540, 890], [300, 760, 0.8], [1330, 770, 0.8]])}
      ${blooms([[110, 960, '#ffc1dc'], [230, 900, '#fff'], [1380, 980, '#ffd7a8'], [1500, 940, '#fff'], [60, 820, '#e3d4ff'], [1560, 800, '#ffc1dc']])}</g>`;

  SCN.farm = () => html`
    <g class="far">${sky()}${cloudS(300, 150, 0.9)}${cloudS(1000, 120, 0.7)}
      <path d="M0 560C300 470 600 480 860 530S1300 520 1600 470V700H0Z" fill="#dcefc6"/>
      <path d="M520 520L760 500L820 560L560 590Z" fill="#f3e6b0"/><path d="M820 520L1060 510L1100 560L860 570Z" fill="#cde8b0"/><path d="M180 560L420 540L470 600L220 610Z" fill="#cfe9b4"/></g>
    <g class="mid">
      <g transform="translate(990 300)"><rect x="0" y="120" width="300" height="230" fill="#f7c2b6"/><path d="M-26 132L150 20L326 132Z" fill="#eda89b"/><rect x="104" y="210" width="92" height="140" fill="#fbe1d8"/><path d="M104 210L196 350M196 210L104 350" stroke="#f7c2b6" stroke-width="12"/><rect x="128" y="146" width="44" height="40" rx="6" fill="#fff4ee"/><path d="M-26 132L150 20L326 132" fill="none" stroke="#fff6f0" stroke-width="16" stroke-linejoin="round"/></g>
      <g transform="translate(1320 270)"><rect x="0" y="40" width="90" height="320" rx="10" fill="#e2e6f0"/><path d="M0 46Q45 -18 90 46Z" fill="#cfd6e6"/></g>
      ${treeS(90, 600, 0.85)}
      <g fill="#f2dcc0">${[180, 320, 460, 600, 740].map((x) => html`<rect x=${x} y="590" width="22" height="110" rx="6"/>`)}<rect x="160" y="612" width="620" height="18" rx="9"/><rect x="160" y="654" width="620" height="18" rx="9"/></g>${treeS(1500, 620, 0.8)}</g>
    <g class="near"><path d="M0 720Q420 660 820 700T1600 690V1000H0Z" fill="#b2e296"/><path d="M0 880Q520 830 1020 860T1600 850V1000H0Z" fill="#a3dc86"/>
      ${tufts([[80, 930], [210, 980], [1400, 960], [1530, 910]])}</g>`;

  SCN.kitchen = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#fff0e2"/>
      <g fill="#e2f1f7">${Array.from({ length: 16 }, (_, i) => Array.from({ length: 3 }, (_, j) => html`<rect x=${i * 100 + 4} y=${420 + j * 72} width="92" height="64" rx="8"/>`))}</g>
      <g transform="translate(620 90)"><rect width="360" height="290" rx="22" fill="#fffaf4"/><rect x="22" y="22" width="316" height="246" rx="12" fill="#cdeeff"/><circle cx="250" cy="96" r="30" fill="#fff6c4"/>${cloudS(130, 150, 0.45, 0.95)}<rect x="171" y="22" width="18" height="246" fill="#fffaf4"/>
        <path d="M-30 -10H390V20Q300 52 180 26Q60 52 -30 20Z" fill="#ffd9c7"/></g></g>
    <g class="mid">
      <g fill="#d5ece2"><rect x="0" y="60" width="440" height="230" rx="16"/><rect x="1160" y="60" width="440" height="230" rx="16"/></g>
      <g fill="#c4e2d6"><rect x="200" y="160" width="40" height="12" rx="6"/><rect x="1360" y="160" width="40" height="12" rx="6"/></g>
      <path d="M220 60V290M1380 60V290" stroke="#c4e2d6" stroke-width="8"/>
      <rect x="0" y="600" width="1600" height="82" fill="#d5ece2"/>
      <g fill="#e2f3ec">${Array.from({ length: 8 }, (_, i) => html`<rect x=${i * 200 + 14} y="616" width="172" height="58" rx="8"/>`)}</g>
      <g fill="#c4e2d6">${Array.from({ length: 8 }, (_, i) => html`<rect x=${i * 200 + 80} y="626" width="40" height="9" rx="4.5"/>`)}</g>
      <rect x="0" y="584" width="1600" height="22" rx="8" fill="#f4dcc0"/>
      <g transform="translate(1180 470)"><rect width="250" height="130" rx="12" fill="#e6e9f2"/><rect x="24" y="22" width="200" height="22" rx="11" fill="#d6dbe8"/>${[50, 120, 190].map((x) => html`<circle cx=${x} cy="86" r="22" fill="#d6dbe8"/>`)}</g></g>
    <g class="near"><rect y="680" width="1600" height="320" fill="#ecc79a"/><g stroke="#e3b982" stroke-width="6">${[740, 820, 910].map((y) => html`<line x1="0" y1=${y} x2="1600" y2=${y}/>`)}</g>
      <rect y="672" width="1600" height="16" fill="#e3b982"/></g>`;

  // Day palettes for the bedroom's rooms, so indoor games don't all share one room: wall, stripes, curtains, rug (, rug opacity).
  const ROOMS = {
    peach: ['#fff0e2', '#fde4cf', '#ffc9d6', '#ffd3e2'],
    mint: ['#ebf7f0', '#d9f0e3', '#bfe6cf', '#c6ebd6'],
    sky: ['#eaf3fc', '#d8e8f8', '#bcd7f2', '#c9def7', 0.95],
    lemon: ['#fff8de', '#fcefc4', '#ffd98c', '#ffe3a3'],
    lilac: ['#f4ebfa', '#e9ddf5', '#dcc6ef', '#e9cdef'],
  };
  SCN.bedroom = (o = {}) => {
    const night = !!o.night, R = ROOMS[o.room] || ROOMS.peach, wall = night ? '#ece2f4' : R[0];
    return html`
    <g class="far"><rect width="1600" height="1000" fill=${wall}/>
      <g fill=${night ? '#e2d6ee' : R[1]}>${Array.from({ length: 17 }, (_, i) => html`<rect x=${i * 100 + 30} y="0" width="40" height="640" rx="20"/>`)}</g>
      <g transform="translate(900 110)"><rect width="330" height="300" rx="24" fill="#fffaf4"/><rect x="22" y="22" width="286" height="256" rx="14" fill=${night ? '#55609e' : '#cdeeff'}/>
        ${night ? html`<path d="M220 70A40 40 0 1 0 250 130A34 34 0 1 1 220 70Z" fill="#fff3c2"/><g fill="#fff3c2">${[[70, 80], [120, 150], [80, 210], [250, 210], [170, 60]].map(([x, y]) => html`<circle cx=${x} cy=${y} r="5"/>`)}</g>` : cloudS(150, 160, 0.5, 0.95)}
        <rect x="156" y="22" width="18" height="256" fill="#fffaf4"/><rect x="22" y="140" width="286" height="16" fill="#fffaf4"/></g>
      <path d="M860 90H920V450Q880 470 860 450Z" fill=${night ? '#ffc9d6' : R[2]}/><path d="M1270 90H1210V450Q1250 470 1270 450Z" fill=${night ? '#ffc9d6' : R[2]}/><rect x="840" y="78" width="450" height="20" rx="10" fill="#e8c8a8"/></g>
    <g class="mid">
      <g transform="translate(1300 470)"><rect width="230" height="170" rx="14" fill="#f2d4b4"/><rect x="20" y="20" width="190" height="56" rx="10" fill="#f7e0c6"/><rect x="20" y="92" width="190" height="56" rx="10" fill="#f7e0c6"/><rect x="95" y="44" width="40" height="10" rx="5" fill="#e2bd98"/><rect x="95" y="116" width="40" height="10" rx="5" fill="#e2bd98"/></g>
      <g transform="translate(90 400)"><rect width="300" height="250" rx="16" fill="#f2d4b4"/>${[30, 110, 190].map((y) => html`<rect x="24" y=${y} width="252" height="62" rx="10" fill="#f7e0c6"/><rect x="130" y=${y + 26} width="40" height="10" rx="5" fill="#e2bd98"/>`)}</g>
      <g transform="translate(192 254)"><rect x="40" y="0" width="16" height="130" fill="#e8c8a8"/><path d="M-10 0L48 -70L106 0Z" fill=${night ? '#ffe8a3' : '#ffd8b8'}/>${night && html`<circle cx="48" cy="-20" r="110" fill="#fff3c2" opacity=".35"/>`}<rect x="-6" y="126" width="108" height="20" rx="8" fill="#e8c8a8"/></g>
      <rect x="0" y="640" width="1600" height="22" fill="#f2d4b4"/></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#ecc79a"/><g stroke="#e3b982" stroke-width="6">${[720, 800, 890].map((y) => html`<line x1="0" y1=${y} x2="1600" y2=${y}/>`)}</g>
      <ellipse cx="800" cy="860" rx="560" ry="88" fill=${night ? '#e3c6e0' : R[3]} opacity=${night ? 0.75 : R[4] || 0.75}/></g>`;
  };

  SCN.bathroom = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#e4f4fb"/>
      <g fill="none" stroke="#d2ebf6" stroke-width="6">${Array.from({ length: 17 }, (_, i) => html`<line x1=${i * 100} y1="0" x2=${i * 100} y2="640"/>`)}${Array.from({ length: 7 }, (_, j) => html`<line x1="0" y1=${j * 100} x2="1600" y2=${j * 100}/>`)}</g>
      <g transform="translate(660 70)"><rect width="280" height="190" rx="95" fill="#fffaf4"/><rect x="20" y="20" width="240" height="150" rx="75" fill="#d8f0ff"/><path d="M70 60L110 40M90 120L170 60" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/></g>
      ${[[240, 200, 30], [380, 140, 18], [1260, 180, 34], [1400, 260, 20], [1180, 320, 14]].map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff" opacity=".75"/>`)}</g>
    <g class="mid">
      <g transform="translate(70 330)"><rect x="40" y="0" width="200" height="150" rx="20" fill="#fffaf4"/><rect x="58" y="18" width="164" height="114" rx="14" fill="#d8f0ff"/><rect x="0" y="190" width="280" height="40" rx="16" fill="#fffaf4"/><rect x="110" y="228" width="60" height="90" fill="#eef6fb"/><rect x="126" y="160" width="28" height="36" rx="8" fill="#d6e0ea"/></g>
      <g transform="translate(1190 430)"><rect x="0" y="40" width="420" height="190" rx="70" fill="#fffaf4"/><rect x="-10" y="30" width="440" height="34" rx="17" fill="#f4f8fb"/><rect x="40" y="226" width="30" height="34" rx="10" fill="#e6edf3"/><rect x="340" y="226" width="30" height="34" rx="10" fill="#e6edf3"/><path d="M380 30V-60Q380 -90 350 -90H330" fill="none" stroke="#d6e0ea" stroke-width="16" stroke-linecap="round"/>
        ${[[60, 20, 24], [110, 6, 30], [170, 18, 22], [230, 4, 28]].map(([x, y, r]) => html`<circle cx=${x} cy=${y} r=${r} fill="#fff"/>`)}</g></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#cfe9f5"/><g fill="#c1e1f0">${Array.from({ length: 8 }, (_, i) => Array.from({ length: 3 }, (_, j) => ((i + j) % 2 ? html`<rect x=${i * 200} y=${660 + j * 120} width="200" height="120"/>` : null)))}</g>
      <rect y="650" width="1600" height="16" fill="#b9dbea"/><rect x="560" y="800" width="480" height="110" rx="55" fill="#ffe1ec" opacity=".85"/></g>`;

  SCN.beach = () => html`
    <g class="far">${sky('#bfe6ff', '#eef9ff')}<circle cx="1320" cy="160" r="70" fill="#fff6c4"/>${cloudS(330, 170, 0.85)}${cloudS(900, 120, 0.6)}
      <rect y="500" width="1600" height="190" fill="#bfe9f2"/><path d="M1140 500Q1230 440 1330 470Q1400 450 1460 500Z" fill="#cfe6c8"/><rect x="1300" y="404" width="22" height="74" rx="6" fill="#fbe3dc"/><path d="M1296 404H1326L1311 386Z" fill="#f6c7bc"/></g>
    <g class="mid"><g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"><path d="M120 560q30 -14 60 0t60 0"/><path d="M640 600q30 -14 60 0t60 0"/><path d="M1080 572q30 -14 60 0t60 0"/><path d="M380 640q30 -14 60 0t60 0"/></g>
      <path d="M0 690Q300 650 620 672T1240 660T1600 670V1000H0Z" fill="#fbebcd"/></g>
    <g class="near"><path d="M0 760Q420 720 820 744T1600 736V1000H0Z" fill="#f8e2b8"/>
      <g transform="translate(120 760)"><ellipse cx="0" cy="0" rx="120" ry="54" fill="#e9dccb"/><ellipse cx="90" cy="20" rx="70" ry="36" fill="#f0e5d6"/></g>
      ${tufts([[1440, 780, 1.1], [1500, 790], [1380, 800, 0.8], [240, 830, 0.9]], '#cfe0a6')}
      <g fill="#f2cfb0">${[[360, 940], [1240, 900], [1350, 960], [1520, 930]].map(([x, y]) => html`<ellipse cx=${x} cy=${y} rx="14" ry="9"/>`)}</g></g>`;

  SCN.garage = () => html`
    <g class="far"><rect width="1600" height="1000" fill="#e8edf4"/>
      <g transform="translate(520 120)"><rect width="560" height="440" rx="16" fill="#d9e1ec"/><rect x="24" y="24" width="512" height="416" fill="#cdeeff"/>
        <path d="M24 300Q150 250 280 280T536 270V440H24Z" fill="#cfeab8"/><rect x="24" y="360" width="512" height="80" fill="#e6e2ea"/><path d="M40 400H520" stroke="#fffaf0" stroke-width="10" stroke-dasharray="44 34"/>${cloudS(170, 110, 0.5, 0.95)}${treeS(440, 290, 0.45)}
        <g fill="#dfe6ef">${[0, 1, 2, 3].map((i) => html`<rect x="24" y=${24 + i * 26} width="512" height="16"/>`)}</g></g></g>
    <g class="mid">
      <g transform="translate(70 200)"><rect width="300" height="260" rx="12" fill="#efe6d8"/><g fill="#e2d5c1">${Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j) => html`<circle cx=${30 + i * 48} cy=${30 + j * 50} r="5"/>`))}</g>
        <path d="M70 60V180M70 60Q50 40 60 24M70 60Q90 40 80 24" stroke="#d6c4ab" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M200 70H260V100H200Z M222 100V190" fill="none" stroke="#d6c4ab" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/></g>
      <g transform="translate(40 500)"><rect width="380" height="30" rx="8" fill="#e8d2b4"/><rect x="20" y="30" width="22" height="150" fill="#e8d2b4"/><rect x="338" y="30" width="22" height="150" fill="#e8d2b4"/></g>
      <g transform="translate(1210 360)"><rect width="300" height="300" rx="14" fill="#f3dfc4"/><rect x="20" y="24" width="260" height="70" rx="10" fill="#f8ead6"/><rect x="20" y="114" width="260" height="70" rx="10" fill="#f8ead6"/><rect x="20" y="204" width="260" height="70" rx="10" fill="#f8ead6"/>${[59, 149, 239].map((y) => html`<rect x="130" y=${y} width="40" height="10" rx="5" fill="#ead2b0"/>`)}</g></g>
    <g class="near"><rect y="660" width="1600" height="340" fill="#e6e1d9"/><rect y="652" width="1600" height="16" fill="#d9d3c9"/>
      <path d="M180 960L330 690M1420 960L1270 690" stroke="#f3e7b5" stroke-width="16" stroke-linecap="round"/></g>`;

  SCN.garden = () => html`
    <g class="far">${sky()}${cloudS(260, 160, 0.9)}${cloudS(1150, 130, 0.7)}<circle cx="1420" cy="150" r="60" fill="#fff6c4"/>
      ${bushS(130, 560, 1.3, '#cdeab8', '#dcf1cb')}${bushS(520, 560, 1.1, '#cdeab8', '#dcf1cb')}${bushS(960, 560, 1.25, '#cdeab8', '#dcf1cb')}${bushS(1420, 560, 1.2, '#cdeab8', '#dcf1cb')}</g>
    <g class="mid">
      <g fill="#f6e7d2">${Array.from({ length: 17 }, (_, i) => html`<path d=${`M${i * 100 + 10} 640V500L${i * 100 + 40} 470L${i * 100 + 70} 500V640Z`}/>`)}<rect x="0" y="530" width="1600" height="22" rx="8"/><rect x="0" y="596" width="1600" height="22" rx="8"/></g>
      <g transform="translate(1250 370)"><rect width="260" height="270" fill="#e6d6f0"/><path d="M-30 20L130 -70L290 20Z" fill="#d8c3e8"/><rect x="90" y="120" width="80" height="150" rx="8" fill="#f1e8f8"/><rect x="30" y="60" width="50" height="44" rx="6" fill="#f6f1fb"/></g>
      ${treeS(160, 600, 0.9)}</g>
    <g class="near"><path d="M0 680Q420 640 820 664T1600 656V1000H0Z" fill="#b2e296"/>
      <path d="M150 780Q800 730 1450 780Q1480 860 1440 900Q800 940 160 900Q120 860 150 780Z" fill="#e3c9a8"/>
      <g fill="#d8bb95">${[[300, 830], [520, 860], [760, 820], [980, 870], [1200, 830], [420, 880], [1100, 880]].map(([x, y]) => html`<ellipse cx=${x} cy=${y} rx="18" ry="7"/>`)}</g>
      ${tufts([[60, 920], [130, 970], [1480, 950], [1550, 900]])}${blooms([[90, 870, '#ffc1dc'], [1520, 860, '#fff'], [40, 990, '#ffd7a8'], [1560, 990, '#e3d4ff']])}</g>`;

  // snow day for the end of Big and Little: round snowy trees and a sledging slope, no pines
  SCN.snowy = () => html`
    <g class="far">${sky('#cfe3f5', '#eef5fb')}${cloudS(300, 160, 0.9, 0.85)}${cloudS(1180, 130, 0.75, 0.85)}</g>
    <g class="mid">${hills(560, 120, '#f1f6fb', 40)}
      ${[[150, 600, 0.95], [1470, 590, 1.1], [660, 520, 0.42], [740, 532, 0.34]].map(([x, y, k]) => html`${treeS(x, y, k, '#cfe3d6', '#e2eee6', '#d9c6b4')}<g transform=${tr(x, y, k)} fill="#fff"><ellipse cx="0" cy="-140" rx="44" ry="18"/><ellipse cx="-58" cy="-84" rx="30" ry="12"/><ellipse cx="60" cy="-88" rx="30" ry="12"/></g>`)}
      ${hills(650, 60, '#e9f1f9', -60)}</g>
    <g class="near"><path d="M0 700Q420 640 820 676T1600 668V1000H0Z" fill="#f6f9fd"/><path d="M0 860Q500 820 1000 850T1600 836V1000H0Z" fill="#edf3fa"/>
      <g fill="#fff">${[[120, 120], [420, 260], [700, 90], [980, 300], [1300, 220], [1500, 80], [260, 420], [1120, 440], [560, 380], [1420, 380]].map(([x, y]) => html`<circle class="flake" cx=${x} cy=${y} r="9"/>`)}</g></g>`;
  // extras
  SCN.picnic = () => html`${SCN.meadow()}<g class="near"><path d="M420 760L1180 760L1290 950L310 950Z" fill="#fff6ee"/><g fill="#ffcfd4">${[0, 1, 2, 3, 4, 5].map((i) => html`<path d=${`M${f(420 + i * 126.7)} 760L${f(420 + i * 126.7 + 63.3)} 760L${f(310 + i * 163.3 + 81.7)} 950L${f(310 + i * 163.3)} 950Z`}/>`)}</g><path d="M310 950H1290L1280 970H320Z" fill="#f2b8bf"/></g>`;
  SCN.pond = () => html`${SCN.meadow()}<g class="near"><ellipse cx="800" cy="850" rx="560" ry="120" fill="#cbeaf5"/><ellipse cx="800" cy="840" rx="500" ry="96" fill="#bfe4f2"/><g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"><path d="M520 820q30 -12 60 0t60 0"/><path d="M900 880q30 -12 60 0t60 0"/></g>
    <g fill="#b6df9c">${[[260, 790], [1330, 800], [300, 880], [1290, 890]].map(([x, y]) => html`<path d=${`M${x} ${y}q-6 -60 6 -90q4 40 4 90Z M${x + 16} ${y}q4 -50 18 -70q-6 40 -8 70Z`}/>`)}</g></g>`;
  SCN.playroom = (o = {}) => SCN.bedroom({ night: o.night != null ? o.night : true });
  // the same room in other colours (lead, Dec 11): nursery mint, hall sky blue, studio lemon, kidsroom lilac
  SCN.nursery = (o = {}) => SCN.bedroom({ ...o, room: 'mint' });
  SCN.hall = (o = {}) => SCN.bedroom({ ...o, room: 'sky' });
  SCN.studio = (o = {}) => SCN.bedroom({ ...o, room: 'lemon' });
  SCN.kidsroom = (o = {}) => SCN.bedroom({ ...o, room: 'lilac' });

  const SCENE_LIST = Object.keys(SCN);
  function scene(kind, o = {}) { return svgScene(kind, (SCN[kind] || SCN.meadow)(o)); }
