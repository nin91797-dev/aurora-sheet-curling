// Rendering: pebbled ice, house rings, granite stones with handles and shadows,
// brush trails that fade, broom cursor, aim trajectory, aurora sheen.
import { W, H, SHEET, HOUSE, HACK_X, HOG_X, BACK_X, STONE_R, TEAMS, PALETTE } from './config.js';

let iceCanvas = null;
function buildIce() {
  iceCanvas = document.createElement('canvas'); iceCanvas.width = W; iceCanvas.height = H;
  const c = iceCanvas.getContext('2d');
  c.fillStyle = PALETTE.boards; c.fillRect(0, 0, W, H);
  // Aurora wash over the boards.
  for (const [x, col] of [[240, 'rgba(64,190,160,0.07)'], [640, 'rgba(80,130,220,0.06)'], [1040, 'rgba(150,110,220,0.05)']]) {
    const g = c.createRadialGradient(x, -60, 40, x, -60, 560);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // Sheet with a soft vertical gradient and pebbled texture.
  // Round 7: deeper blue ice — the middle band was blowing out to white.
  const g = c.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  g.addColorStop(0, '#6d99b8'); g.addColorStop(0.28, '#a3c4da'); g.addColorStop(0.52, '#bdd6e6');
  g.addColorStop(0.78, '#92b6cf'); g.addColorStop(1, '#5d87a8'); // round 18: deeper, colder ice
  roundRect(c, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 26);
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  // Round 19: pebble grain finer + fainter (tester r18: read as falling snow).
  for (let i = 0; i < 6800; i++) {
    const x = SHEET.x0 + rnd() * (SHEET.x1 - SHEET.x0), y = SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0);
    c.fillStyle = rnd() < 0.5 ? 'rgba(140,190,215,0.11)' : 'rgba(255,255,255,0.22)';
    c.beginPath(); c.arc(x, y, 0.35 + rnd() * 0.75, 0, 6.29); c.fill();
  }
  // Faint skate/slide sheen bands.
  for (let i = 0; i < 26; i++) {
    const y = SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0);
    c.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.08})`; c.lineWidth = 3 + rnd() * 9;
    c.beginPath(); c.moveTo(SHEET.x0, y); c.bezierCurveTo(420, y + rnd() * 30 - 15, 820, y + rnd() * 30 - 15, SHEET.x1, y); c.stroke();
  }
  // Deep-ice cracks: fine branching fractures under the pebble.
  for (let i = 0; i < 34; i++) {
    let x = SHEET.x0 + rnd() * (SHEET.x1 - SHEET.x0), y = SHEET.y0 + rnd() * (SHEET.y1 - SHEET.y0);
    let a = rnd() * 6.29;
    c.strokeStyle = `rgba(90,150,190,${0.10 + rnd() * 0.14})`; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 6; k++) { a += (rnd() - 0.5) * 1.1; x += Math.cos(a) * (14 + rnd() * 26); y += Math.sin(a) * (8 + rnd() * 16); c.lineTo(x, y); }
    c.stroke();
  }
  // Aurora reflection: long diagonal sheen ribbons frozen into the ice.
  for (const [off, col] of [[-160,'rgba(64,190,160,0.05)'],[60,'rgba(80,160,230,0.05)'],[300,'rgba(150,110,220,0.04)']]) {
    const rg = c.createLinearGradient(off, SHEET.y0, off + 520, SHEET.y1);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.5, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  }
  // Round 7: deep-ice body — darker blue strata mid-sheet plus a soft
  // reflected glow under the house end, so the centre reads as thick ice
  // with depth instead of a white card.
  const deep = c.createLinearGradient(SHEET.x0, 0, SHEET.x1, 0);
  deep.addColorStop(0, 'rgba(38,96,140,0.05)'); deep.addColorStop(0.45, 'rgba(38,96,140,0.16)');
  deep.addColorStop(0.72, 'rgba(30,84,128,0.20)'); deep.addColorStop(1, 'rgba(38,96,140,0.08)');
  c.fillStyle = deep; c.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  for (let i = 0; i < 9; i++) { // submerged strata streaks
    const y = SHEET.y0 + 30 + rnd() * (SHEET.y1 - SHEET.y0 - 60);
    c.strokeStyle = `rgba(46,110,155,${0.05 + rnd() * 0.07})`; c.lineWidth = 6 + rnd() * 16;
    c.beginPath(); c.moveTo(SHEET.x0 + 40, y);
    c.bezierCurveTo(460, y + rnd() * 36 - 18, 860, y + rnd() * 36 - 18, SHEET.x1 - 40, y); c.stroke();
  }
  const refl = c.createRadialGradient(HOUSE.x, HOUSE.y + 150, 20, HOUSE.x, HOUSE.y + 150, 300);
  refl.addColorStop(0, 'rgba(23,69,110,0.20)'); refl.addColorStop(0.55, 'rgba(158,47,38,0.08)');
  refl.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.translate(HOUSE.x, HOUSE.y + 150); c.scale(1, 0.42); c.translate(-HOUSE.x, -(HOUSE.y + 150));
  c.fillStyle = refl; c.beginPath(); c.arc(HOUSE.x, HOUSE.y + 150, 300, 0, 6.29); c.fill(); c.restore();
  c.restore();
  c.save(); c.globalAlpha = 0.10; c.strokeStyle = '#2e7fb8'; c.lineWidth = 10;
  c.beginPath(); c.arc(560, HOUSE.y, 92, 0, 6.29); c.stroke();
  c.beginPath(); c.arc(560, HOUSE.y, 52, 0, 6.29); c.stroke();
  c.fillStyle = '#2e7fb8'; c.font = '900 30px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('AURORA', 560, HOUSE.y + 10); c.restore();
  // Lines: centre, hog lines, back line, hack.
  c.strokeStyle = PALETTE.line; c.lineWidth = 2;
  line(c, SHEET.x0 + 14, HOUSE.y, SHEET.x1 - 14, HOUSE.y);
  c.strokeStyle = '#d84a3a'; c.lineWidth = 5;
  line(c, HOG_X, SHEET.y0 + 8, HOG_X, SHEET.y1 - 8);
  line(c, 430, SHEET.y0 + 8, 430, SHEET.y1 - 8);
  c.strokeStyle = PALETTE.line; c.lineWidth = 3;
  line(c, BACK_X, SHEET.y0 + 8, BACK_X, SHEET.y1 - 8);
  line(c, HOUSE.x, SHEET.y0 + 8, HOUSE.x, SHEET.y1 - 8);
  c.fillStyle = '#33424d';
  roundRect(c, HACK_X - 26, HOUSE.y - 5, 34, 10, 4); c.fill();
  // Round 8 cover competitiveness: soft arena halo behind the house so the
  // scoring end is the instant focal point of a still screenshot.
  // Round 10: feather the halo wider and break the perfect circle —
  // elliptical, multi-stop falloff so no round edge reads in close-up.
  c.save();
  c.translate(HOUSE.x, HOUSE.y); c.scale(1.22, 0.84);
  const halo = c.createRadialGradient(0, 0, 30, 0, 0, 305);
  halo.addColorStop(0, 'rgba(240,205,155,0.20)');
  halo.addColorStop(0.38, 'rgba(240,200,150,0.13)');
  halo.addColorStop(0.62, 'rgba(235,195,145,0.07)');
  halo.addColorStop(0.82, 'rgba(255,190,120,0.045)');
  halo.addColorStop(1, 'rgba(255,190,120,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(0, 0, 305, 0, 6.29); c.fill();
  c.restore();
  // Second, offset wisp so the warm pool feels like arena light, not a disc.
  c.save();
  c.translate(HOUSE.x - 70, HOUSE.y - 46); c.scale(1.35, 0.7); c.rotate(-0.18);
  const wisp = c.createRadialGradient(0, 0, 10, 0, 0, 210);
  wisp.addColorStop(0, 'rgba(245,220,180,0.08)');
  wisp.addColorStop(0.7, 'rgba(255,210,160,0.04)');
  wisp.addColorStop(1, 'rgba(255,210,160,0)');
  c.fillStyle = wisp; c.beginPath(); c.arc(0, 0, 210, 0, 6.29); c.fill();
  c.restore();
  // House rings, painted with a slight inner shadow.
  const ringCols = ['#17456e', '#f4f1e6', '#9e2f26', '#f4f1e6']; // deep navy / ivory / burgundy
  HOUSE.rings.forEach((r, i) => {
    c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 6.29);
    c.fillStyle = ringCols[i]; c.fill();
    c.strokeStyle = 'rgba(10,40,66,0.45)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r - 2, Math.PI * 1.05, Math.PI * 1.75);
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 3; c.stroke(); // top light
  });
  c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 4, 0, 6.29); c.fillStyle = PALETTE.houseRed; c.fill();
  // Board edge + sheet border.
  roundRect(c, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 26);
  c.strokeStyle = PALETTE.boardsEdge; c.lineWidth = 6; c.stroke();
  c.fillStyle = 'rgba(220,245,255,0.75)';
  c.font = '600 15px system-ui, sans-serif'; c.textAlign = 'center';
  // Ad boards + crowd dots along top/bottom edges; left sheet sponsor marks.
  const ads = [['AURORA', '#17495e'], ['GRANITE', '#5e2f28'], ['SWEEP', '#274a3a'], ['HOUSE', '#3d3654'], ['CURL', '#17495e'], ['ICE CO', '#5c4a26']]; // round 18: muted arena signage
  ads.forEach(([txt, col], i) => {
    const x = 314 + i * 149; // round 13: clear of the scoreboard's right edge
    for (const y of [SHEET.y0 - 27]) { // round 14: drop boards 7px, widen chip gap
      // Round 8: micro-gloss so boards read as lit arena signage, not flat
      // colour blocks — vertical light falloff, diagonal sheen, edge lines.
      const bg = c.createLinearGradient(0, y, 0, y + 24);
      bg.addColorStop(0, col); bg.addColorStop(0.45, col); bg.addColorStop(1, 'rgba(0,0,0,0.28)');
      c.fillStyle = col; roundRect(c, x, y, 140, 24, 5); c.fill();
      c.save(); roundRect(c, x, y, 140, 24, 5); c.clip();
      c.fillStyle = bg; c.fillRect(x, y, 140, 24);
      const sheen = c.createLinearGradient(x, y, x + 140, y + 24);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.38, 'rgba(255,255,255,0.20)');
      sheen.addColorStop(0.55, 'rgba(255,255,255,0.05)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sheen; c.fillRect(x, y, 140, 24);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, 140, 1.5); // top rim light
      c.fillStyle = 'rgba(0,0,0,0.30)'; c.fillRect(x, y + 22.5, 140, 1.5); // bottom shade
      c.restore();
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.font = '800 14px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText(txt, x + 70, y + 17);
    }
  });
  // Round 15: fine separator shadow between ad boards and sheet top edge —
  // boards sat ~3px off the sheet boundary and read as stuck to it. A soft
  // cast shadow under the board row plus a hairline light edge separates
  // signage plane from ice plane without moving anything.
  {
    const sep = c.createLinearGradient(0, SHEET.y0 - 3, 0, SHEET.y0 + 9);
    sep.addColorStop(0, 'rgba(8,32,50,0.27)'); // round 17: mid-span more transparent (tester r16)
    sep.addColorStop(0.35, 'rgba(8,32,50,0.12)');
    sep.addColorStop(1, 'rgba(8,32,50,0)');
    // Round 16: feather both ends of the separator (tester: ends closed
    // off too straight) — draw in 2px vertical strips whose alpha ramps
    // in/out over the outer 34px, so the shadow dissolves instead of
    // ending in a hard vertical edge. Hairline light edge feathers too.
    const sepX = 308, sepW = 6 * 149 - 3, feather = 34;
    for (let sx = 0; sx < sepW; sx += 2) {
      const edge = Math.min(sx, sepW - sx);
      const ramp = Math.min(1, edge / feather);
      const a = ramp * ramp * (3 - 2 * ramp); // smoothstep
      c.globalAlpha = a;
      c.fillStyle = sep;
      c.fillRect(sepX + sx, SHEET.y0 - 3, 2, 12);
      c.fillStyle = 'rgba(255,255,255,0.38)';
      c.fillRect(sepX + sx, SHEET.y0 - 3.5, 2, 1);
    }
    c.globalAlpha = 1;
  }
  // Crowd as tiered seat rows (round 6): aligned muted heads on dark stands,
  // not confetti scattered over the boards.
  let cs = 424242; const crnd = () => (cs = (cs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  // Round 11: desaturated toward grey so dark stands stop fragmenting.
  const crowdCols = ['#8a7a6c', '#6e5c56', '#55636e', '#8d887c', '#5f6a5f', '#736a76'];
  for (const bandY of [2, H - 30]) {
    c.fillStyle = 'rgba(8,28,38,0.55)'; c.fillRect(0, bandY, W, 28);
    for (let row = 0; row < 3; row++) {
      for (let x = 18 + row * 7; x < W - 12; x += 15) {
        if (crnd() < 0.18) continue; // empty seats
        c.fillStyle = crowdCols[(crnd() * crowdCols.length) | 0];
        c.globalAlpha = 0.30 + row * 0.06;
        c.beginPath(); c.arc(x + (crnd() - 0.5) * 3, bandY + 6 + row * 8, 2.2, 0, 6.29); c.fill();
      }
    }
  }
  c.globalAlpha = 1;
  c.save(); c.globalAlpha = 0.13; c.fillStyle = '#2e7fb8';
  c.font = '900 26px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('EST. 2026', 300, HOUSE.y - 120); c.fillText('SHEET A', 300, HOUSE.y + 140);
  c.restore();
  // Left-middle fill (round 4): delivery-lane sheen, centre-line measure
  // ticks, guard-zone tint and a spare-stone rack along the left boards.
  c.save(); c.beginPath();
  roundRect(c, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 26); c.clip();
  const lane = c.createLinearGradient(0, HOUSE.y - 70, 0, HOUSE.y + 70);
  lane.addColorStop(0, 'rgba(255,255,255,0)'); lane.addColorStop(0.5, 'rgba(255,255,255,0.20)');
  lane.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = lane; c.fillRect(150, HOUSE.y - 70, 700, 140);
  c.fillStyle = 'rgba(46,127,184,0.055)'; // free-guard zone tint
  c.fillRect(430, SHEET.y0 + 10, HOG_X - 430, SHEET.y1 - SHEET.y0 - 20);
  c.strokeStyle = 'rgba(90,140,170,0.45)'; c.lineWidth = 2;
  for (let x = 230; x <= 800; x += 57) line(c, x, HOUSE.y - 7, x, HOUSE.y + 7);
  c.fillStyle = 'rgba(70,120,150,0.5)'; c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('free guard zone', 630, SHEET.y0 + 30);
  c.restore();
  c.save(); // spare-stone rack, left boards, clear of HUD clusters
  c.fillStyle = 'rgba(10,34,44,0.55)'; roundRect(c, 76, 196, 34, 328, 8); c.fill();
  c.strokeStyle = 'rgba(160,210,230,0.35)'; c.lineWidth = 1.5; c.stroke();
  for (let i = 0; i < 6; i++) {
    const y = 224 + i * 54, col = i % 2 ? '#4d8fa3' : '#c25547';
    c.beginPath(); c.arc(93, y + 3, 13, 0, 6.29); c.fillStyle = '#4c5864'; c.fill();
    c.beginPath(); c.arc(93, y, 13, 0, 6.29); c.fillStyle = '#8d99a6'; c.fill();
    c.beginPath(); c.arc(93, y, 7.5, 0, 6.29); c.fillStyle = col; c.fill();
    c.strokeStyle = 'rgba(20,30,40,0.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(87, y); c.quadraticCurveTo(93, y - 5, 99, y); c.stroke();
  }
  c.restore();
  c.fillStyle = 'rgba(220,245,255,0.75)';
  c.font = '600 15px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('A U R O R A   S H E E T', W / 2, 44);
  c.font = '12px system-ui, sans-serif'; c.fillStyle = 'rgba(190,225,240,0.55)';
  c.fillText('hog line', HOG_X, SHEET.y1 + 26);
  c.fillText('back line', BACK_X - 6, SHEET.y1 + 26);
  c.fillText('hack', HACK_X - 8, SHEET.y1 + 26);
  // Arena lighting: warm pools over hack and house, cool vignette at edges.
  for (const [lx, col] of [[HOUSE.x, 'rgba(255,214,150,0.13)'], [HACK_X + 60, 'rgba(255,214,150,0.09)']]) {
    const lg = c.createRadialGradient(lx, HOUSE.y, 30, lx, HOUSE.y, 330);
    lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lg; c.fillRect(0, 0, W, H);
  }
  const vg = c.createRadialGradient(W/2, H/2, H*0.42, W/2, H/2, W*0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,20,30,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}
const line = (c, x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function drawStone(c, s, t) {
  const team = TEAMS[s.team];
  c.save(); c.translate(s.x, s.y);
  c.beginPath(); c.ellipse(5, 8, STONE_R + 3, STONE_R * 0.8, 0, 0, 6.29);
  c.fillStyle = 'rgba(24,58,80,0.38)'; c.fill(); // heavy contact shadow
  // Side wall: a dark offset disc under the top face gives the stone real
  // thickness (round 3 — stones read as 20kg granite, not cartoon discs).
  const wall = c.createLinearGradient(0, -STONE_R, 0, STONE_R + 6);
  wall.addColorStop(0, '#6b7885'); wall.addColorStop(0.7, PALETTE.graniteDark); wall.addColorStop(1, '#3e4a55');
  c.beginPath(); c.arc(0, 5, STONE_R, 0, 6.29); c.fillStyle = wall; c.fill();
  c.beginPath(); c.arc(0, 5, STONE_R, 0.15 * Math.PI, 0.85 * Math.PI);
  c.strokeStyle = 'rgba(20,32,42,0.55)'; c.lineWidth = 2; c.stroke();
  c.translate(0, -2); // top face sits above the wall
  const g = c.createRadialGradient(-5, -6, 4, 0, 0, STONE_R + 2);
  g.addColorStop(0, '#9fabb6'); g.addColorStop(0.55, PALETTE.granite); g.addColorStop(1, '#66737f');
  c.beginPath(); c.arc(0, 0, STONE_R, 0, 6.29); c.fillStyle = g; c.fill();
  // Granite speckle: deterministic matte grain so stones stop looking glossy.
  c.save(); c.beginPath(); c.arc(0, 0, STONE_R - 1, 0, 6.29); c.clip();
  let sd = 987654321; const srnd = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 200; i++) {
    const a = srnd() * 6.29, rr = Math.sqrt(srnd()) * (STONE_R - 2);
    c.fillStyle = srnd() < 0.45 ? 'rgba(38,48,58,0.5)' : (srnd() < 0.5 ? 'rgba(235,240,244,0.55)' : 'rgba(120,132,142,0.5)');
    c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, 0.6 + srnd() * 1.1, 0, 6.29); c.fill();
  }
  c.restore();
  c.beginPath(); c.arc(0, 0, STONE_R, 0, 6.29);
  c.strokeStyle = 'rgba(32,45,58,0.8)'; c.lineWidth = 2.2; c.stroke();
  // Matte rim light along the lower edge, where the top face meets the wall.
  c.beginPath(); c.arc(0, 0, STONE_R - 1.2, 0.2 * Math.PI, 0.8 * Math.PI);
  c.strokeStyle = 'rgba(230,238,244,0.4)'; c.lineWidth = 1.6; c.stroke();
  // Running band + coloured insert.
  c.beginPath(); c.arc(0, 0, STONE_R - 3.5, 0, 6.29);
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.stroke();
  // Matte insert: flat desaturated fill, frost speckle, no glossy highlight.
  c.beginPath(); c.arc(0, 0, 10.5, 0, 6.29); c.fillStyle = team.main; c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, 10.5, 0, 6.29); c.clip();
  let isd = 13579; const irnd = () => (isd = (isd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 70; i++) {
    const a = irnd() * 6.29, rr = Math.sqrt(irnd()) * 10;
    c.fillStyle = irnd() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(20,28,36,0.18)';
    c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, 0.5 + irnd() * 0.9, 0, 6.29); c.fill();
  }
  const shade = c.createLinearGradient(0, -10, 0, 11);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)'); shade.addColorStop(1, 'rgba(0,0,0,0.22)');
  c.fillStyle = shade; c.fillRect(-11, -11, 22, 22);
  c.restore();
  c.beginPath(); c.arc(0, 0, 10.5, 0, 6.29);
  c.strokeStyle = 'rgba(20,30,40,0.5)'; c.lineWidth = 1.2; c.stroke();
  // Handle, rotating with the stone's spin: thick grip, cast shadow, metal posts.
  c.rotate(s.angle);
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(25,40,52,0.4)'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-8, 2.5); c.quadraticCurveTo(0, -5, 8, 2.5); c.stroke();
  c.strokeStyle = team.dark; c.lineWidth = 5.5;
  c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -7.5, 8, 0); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-7, -1.6); c.quadraticCurveTo(0, -8.4, 7, -1.6); c.stroke();
  c.fillStyle = '#d7dee5';
  c.beginPath(); c.arc(-8, 0, 2.8, 0, 6.29); c.arc(8, 0, 2.8, 0, 6.29); c.fill();
  c.strokeStyle = 'rgba(40,55,68,0.6)'; c.lineWidth = 1;
  c.beginPath(); c.arc(-8, 0, 2.8, 0, 6.29); c.arc(8, 0, 2.8, 0, 6.29); c.stroke();
  c.restore();
  if (s.moving) { // ice spray behind a fast stone
    const v = Math.hypot(s.vx, s.vy);
    if (v > 120) {
      c.save(); c.globalAlpha = Math.min(0.5, v / 900); c.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const back = 14 + i * 7, spread = (Math.sin(t * 31 + i * 2.4) * 6);
        c.beginPath();
        c.arc(s.x - s.vx / v * back - s.vy / v * spread, s.y - s.vy / v * back + s.vx / v * spread, 2.2 - i * 0.3, 0, 6.29);
        c.fill();
      }
      c.restore();
    }
  }
}

function drawBroom(c, x, y, active, t) {
  // Real curling broom: carbon shaft with grip, angled neck, fabric pad head
  // with woven texture and end caps (round 4 — was a yellow cartoon block).
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * (active ? 26 : 3)) * (active ? 0.14 : 0.03));
  c.beginPath(); c.ellipse(3, 10, 24, 6, 0, 0, 6.29);
  c.fillStyle = 'rgba(24,58,80,0.30)'; c.fill(); // contact shadow
  c.lineCap = 'round';
  // Round 15: shaft as a gently bowed quadratic so the broom flexes under
  // load instead of reading as a rigid stick at close-up; sheen/grip/neck
  // follow the curve. Round 16: bow half a notch stronger (control point
  // ~7px off chord, was ~4.5) so the flex still reads at cover size.
  c.strokeStyle = '#2c343c'; c.lineWidth = 4.5; // carbon shaft, slight flex
  c.beginPath(); c.moveTo(20, -42); c.quadraticCurveTo(19, -25, 4, -6); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.3; // shaft sheen
  c.beginPath(); c.moveTo(18.6, -41); c.quadraticCurveTo(17.7, -25, 3.2, -7); c.stroke();
  c.strokeStyle = '#171d23'; c.lineWidth = 4.8; // grip, follows shaft curve (round 17: one step slimmer, tester r16)
  c.beginPath(); c.moveTo(20, -42); c.quadraticCurveTo(19.8, -36.5, 17.6, -31); c.stroke();
  c.strokeStyle = '#4a545e'; c.lineWidth = 3.5; // neck joint, eased into head
  c.beginPath(); c.moveTo(4, -6); c.quadraticCurveTo(2.6, -3.4, 1, -1); c.stroke();
  const g = c.createLinearGradient(0, -5, 0, 9);
  g.addColorStop(0, '#7d8894'); g.addColorStop(0.45, '#5d6873'); g.addColorStop(1, '#454f59');
  roundRect(c, -23, -4, 46, 12, 3); c.fillStyle = g; c.fill(); // pad head
  c.strokeStyle = 'rgba(18,26,34,0.65)'; c.lineWidth = 1.2; c.stroke();
  c.save(); roundRect(c, -23, -4, 46, 12, 3); c.clip();
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1; // woven fabric
  for (let i = -22; i <= 22; i += 3) line(c, i, -4, i + 2, 8);
  c.strokeStyle = 'rgba(0,0,0,0.18)';
  for (let j = -1; j <= 7; j += 3) line(c, -23, j, 23, j);
  c.restore();
  c.fillStyle = '#39424b'; // end caps
  roundRect(c, -25, -3, 4, 10, 2); c.fill();
  roundRect(c, 21, -3, 4, 10, 2); c.fill();
  c.strokeStyle = 'rgba(210,225,235,0.5)'; c.lineWidth = 1.4; // pad bottom edge
  line(c, -21, 8.5, 21, 8.5);
  // Brand stripe across the pad (round 5): matte team-red band + wordmark dots,
  // so the head reads as a branded broom pad, not a plain shovel.
  c.save(); roundRect(c, -23, -4, 46, 12, 3); c.clip();
  c.fillStyle = '#a8433a'; c.fillRect(-23, -3.1, 46, 6.4); // round 14: taller band for bigger wordmark
  c.fillStyle = 'rgba(255,244,238,0.92)';
  c.font = '900 5.6px system-ui, sans-serif'; // round 14: brand wordmark up half a size c.textAlign = 'center';
  c.fillText('AURORA', 0, 2.05);
  c.restore();
  c.restore();
}

export function draw(c, state, view) {
  if (!iceCanvas) buildIce();
  c.drawImage(iceCanvas, 0, 0);
  // Ice Memory lanes: glowing aurora ribbons with direction chevrons.
  if (state.lanes && state.lanes.length) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const team of [0, 1]) {
      const pts = state.lanes.filter(L => L.team === team);
      if (pts.length < 2) continue;
      const col = team === 0 ? '196,82,62' : '50,138,172'; // round 18: restrained lane colour, still unmistakable
      // Round 7: one notch narrower so lanes stop competing with the house.
      // Round 8: per-segment alpha with a brightness floor — the far/old end
      // of a lane never fades below 62% strength, so the full ribbon reads
      // end-to-end in a still screenshot (tester: cover red lane far end faint).
      for (const [w, al] of [[15, 0.08], [8.5, 0.16], [3.8, 0.42]]) {
        c.lineWidth = w;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i];
          if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 60) continue;
          const life = Math.max(0, Math.min(1, p1.a ?? 1));
          c.strokeStyle = `rgba(${col},${(al * (0.62 + 0.38 * life)).toFixed(3)})`;
          c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke();
        }
      }
      // chevrons showing the remembered direction (round 11: one notch
      // smaller — tester found cover blue-lane arrows slightly oversized)
      c.strokeStyle = `rgba(255,255,255,0.55)`; c.lineWidth = 1.4;
      pts.forEach((L, i) => { if (i % 4) return;
        const px = -L.dy, py = L.dx;
        c.beginPath();
        c.moveTo(L.x - L.dx*3.2 + px*3.2, L.y - L.dy*3.2 + py*3.2);
        c.lineTo(L.x + L.dx*4.0, L.y + L.dy*4.0);
        c.lineTo(L.x - L.dx*3.2 - px*3.2, L.y - L.dy*3.2 - py*3.2); c.stroke();
      });
    }
    c.restore();
  }
  // Riding sparks (round 20): elongated light streaks along velocity —
  // the old 4-spoke star read as a snowflake; serious broadcast style.
  for (const f of state.laneFx || []) {
    const a = Math.max(0, f.a);
    const sp = Math.hypot(f.vx || -60, f.vy || 0) || 1;
    const ux = (f.vx || -60) / sp, uy = (f.vy || 0) / sp;
    const px = -uy, py = ux;
    const len = 9 + (1 - a) * 13; // streak stretches as it fades
    c.save(); c.globalAlpha = a; c.lineCap = 'round';
    // soft under-glow, flattened along the streak
    const glow = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, len * 0.9);
    glow.addColorStop(0, f.team === 0 ? 'rgba(235,170,135,0.34)' : 'rgba(150,210,240,0.34)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(f.x, f.y, len * 0.9, 0, 6.29); c.fill();
    // three thin parallel streaks, centre longest — no symmetric spokes
    const streaks = [[0, 1, 2.3], [-2.6, 0.55, 1.0], [2.6, 0.42, 1.0]]; // r21: main streak half-step thicker for cover
    for (const [off, frac, w] of streaks) {
      const ox = f.x + px * off, oy = f.y + py * off, L = len * frac;
      const grad = c.createLinearGradient(ox - ux * L, oy - uy * L, ox + ux * L * 0.35, oy + uy * L * 0.35);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, f.team === 0 ? 'rgba(255,224,200,0.95)' : 'rgba(225,246,255,0.95)');
      c.strokeStyle = grad; c.lineWidth = w;
      c.beginPath();
      c.moveTo(ox - ux * L, oy - uy * L);
      c.lineTo(ox + ux * L * 0.35, oy + uy * L * 0.35);
      c.stroke();
    }
    c.fillStyle = f.team === 0 ? '#ffe3cf' : '#e4f7ff';
    c.beginPath(); c.arc(f.x, f.y, 1.5, 0, 6.29); c.fill();
    c.restore();
  }
  // Brush trail: one continuous polished band along the sweep path, fading out.
  if (state.trail.length > 1) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 1; i < state.trail.length; i++) {
      const p0 = state.trail[i - 1], p1 = state.trail[i];
      const seg = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      if (seg > 60) continue;
      const steps = Math.max(1, Math.ceil(seg / 3));
      for (let k = 0; k < steps; k++) {
        const x = p0.x + (p1.x - p0.x) * k / steps, y = p0.y + (p1.y - p0.y) * k / steps;
        c.globalAlpha = p1.a * 0.20; c.fillStyle = '#8fcbe8';
        c.beginPath(); c.arc(x, y, 7.5, 0, 6.29); c.fill();
        c.globalAlpha = p1.a * 0.22; c.fillStyle = '#e8f7fd';
        c.beginPath(); c.arc(x, y, 3.2, 0, 6.29); c.fill();
      }
    }
    c.restore();
  }
  // Aim trajectory preview (simulated with the same friction/curl model).
  if (view.trajectory) {
    c.save();
    view.trajectory.forEach((p, i) => {
      // Round 10: brighter dots with an alpha floor + glow + white core,
      // so the whole aim line reads on pale ice in the 2-aim shot.
      const fade = 1 - i / view.trajectory.length;
      c.globalAlpha = 0.38 + 0.62 * fade;
      c.fillStyle = 'rgba(215,165,70,0.25)';
      c.beginPath(); c.arc(p.x, p.y, 7, 0, 6.29); c.fill();
      c.fillStyle = '#d9a441'; c.strokeStyle = 'rgba(90,55,0,0.8)'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(p.x, p.y, 4.8, 0, 6.29); c.fill(); c.stroke();
      c.globalAlpha = 0.55 + 0.45 * fade;
      c.fillStyle = '#fff8e6';
      c.beginPath(); c.arc(p.x - 1.2, p.y - 1.2, 1.9, 0, 6.29); c.fill();
    });
    c.restore();
  }
  if (view.aimStone) drawStone(c, view.aimStone, view.t);
  const stones = [...state.stones].filter(s => !s.dead).sort((a, b) => a.y - b.y);
  for (const s of stones) drawStone(c, s, view.t);
  if (view.broom) drawBroom(c, view.broom.x, view.broom.y, view.sweeping, view.t);
  // Shot-stone marker: a gold ring on the stone currently counting first.
  if (view.shotStone && !view.shotStone.dead) {
    c.save(); c.strokeStyle = PALETTE.gold; c.lineWidth = 2.4;
    c.setLineDash([6, 5]); c.lineDashOffset = -view.t * 14;
    c.beginPath(); c.arc(view.shotStone.x, view.shotStone.y, STONE_R + 6, 0, 6.29); c.stroke();
    c.restore();
  }
}
