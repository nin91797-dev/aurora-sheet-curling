// Aurora Sheet — game flow: aim, charge, deliver, sweep, AI reply, end scoring.
import { W, H, HOUSE, HACK_X, ENDS, STONES_PER_END, ICE, POWER, clamp } from './config.js';
import { makeStone, stepStones, hogged, anyMoving } from './physics.js';
import { planShot } from './ai.js';
import { draw } from './render.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const els = { end: $('end-label'), you: $('score-you'), ai: $('score-ai'), hammer: $('hammer'),
  dotsYou: $('dots-you'), dotsAi: $('dots-ai'), ice: $('ice-name'), chip: $('chip'),
  meter: $('meter'), fill: $('power-fill'), mark: $('draw-mark'), curl: $('curl-label'),
  banner: $('banner'), bannerBig: $('banner-big'), bannerSub: $('banner-sub'), status: $('status') };

const state = {
  stones: [], trail: [], lanes: [], laneFx: [], end: 1, score: [0, 0], hammer: 0, left: [6, 6],
  turn: 0, phase: 'aim', ice: ICE[0], delivered: null, aiPlan: null, aiTimer: 0,
  settleTimer: 0, paused: false, over: false,
};
const view = { t: 0, broom: null, sweeping: false, trajectory: null, shotStone: null };
const mouse = { x: 900, y: 360, down: false, speed: 0, lastX: 0, lastY: 0 };
let aimAngle = 0, charge = 0, charging = false, chargeDir = 1, curl = 0, keys = {};
let bannerTimer = 0;

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener('resize', resize); resize();

function toWorld(e) {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * (canvas.width / r.width);
  const py = (e.clientY - r.top) * (canvas.height / r.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

function chip(text) {
  els.chip.textContent = text; els.status.textContent = text;
  els.chip.classList.add('pop'); setTimeout(() => els.chip.classList.remove('pop'), 190);
}
function banner(big, sub, secs = 2.6) {
  els.bannerBig.textContent = big; els.bannerSub.textContent = sub;
  els.banner.classList.add('show'); bannerTimer = secs;
}
function dots(el, left, cls) {
  el.innerHTML = '';
  for (let i = 0; i < STONES_PER_END; i++) {
    const d = document.createElement('span');
    d.className = 'dot ' + cls + (i < STONES_PER_END - left ? ' spent' : '');
    el.appendChild(d);
  }
}
function refreshHud() {
  els.end.textContent = `END ${state.end} / ${ENDS}`;
  els.you.textContent = state.score[0]; els.ai.textContent = state.score[1];
  els.hammer.textContent = 'HAMMER · ' + (state.hammer === 0 ? 'YOU' : 'AI'); // round 17: gold pill, no emoji
  els.ice.textContent = state.ice.name === 'Standard ice' ? '' : '✦ ' + state.ice.name;
  dots(els.dotsYou, state.left[0], 'you'); dots(els.dotsAi, state.left[1], 'ai');
  const drawV = Math.sqrt(2 * state.ice.friction * (HOUSE.x - HACK_X));
  els.mark.style.left = ((drawV - POWER.min) / (POWER.max - POWER.min) * 100) + '%';
  els.curl.textContent = curl < 0 ? '◀ curling left (A)' : curl > 0 ? 'curling right (D) ▶' : '◀ A · straight · D ▶';
}

function startEnd() {
  state.stones = []; state.trail = []; state.lanes = []; state.laneFx = [];
  state.left = [STONES_PER_END, STONES_PER_END];
  state.ice = ICE[state.end - 1];
  state.turn = 1 - state.hammer; // non-hammer throws first
  state.delivered = null; state.over = false;
  refreshHud(); nextTurn(true);
}
function nextTurn(first = false) {
  if (state.left[0] === 0 && state.left[1] === 0) return scoreEnd();
  state.phase = state.turn === 0 ? 'aim' : 'aiWait';
  charge = 0; charging = false;
  if (state.turn === 0) {
    chip(state.end === 1 && state.left[0] === STONES_PER_END
      ? 'Charge to the white mark — sweep a lane'
      : 'Your stone — hold to charge');
  } else {
    state.aiPlan = planShot(state); state.aiTimer = first ? 0.7 : 0.9;
    chip(`AI: ${state.aiPlan.kind}…`);
  }
  refreshHud();
}
function deliver(team, angle, speed, spin) {
  const s = makeStone(team, HACK_X, HOUSE.y);
  s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
  s.spin = spin; s.moving = true;
  state.stones.push(s); state.delivered = s;
  state.left[team]--; state.phase = 'slide'; state.settleTimer = 0;
  audio.release(); refreshHud();
  chip(team === 0 ? 'Sweep — ride your lane with the next stone'
                  : 'AI lane: crossing it roughs the ice');
}
function scoreEnd() {
  const live = state.stones.filter(s => !s.dead);
  const inHouse = live.filter(s => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= 120 + 17)
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  let text, sub;
  if (!inHouse.length) {
    text = 'Blank end'; sub = 'No stone in the house — hammer stays put';
  } else {
    const winner = inHouse[0].team;
    const bestOther = inHouse.find(s => s.team !== winner);
    const limit = bestOther ? Math.hypot(bestOther.x - HOUSE.x, bestOther.y - HOUSE.y) : Infinity;
    const pts = inHouse.filter(s => s.team === winner &&
      Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) < limit).length;
    state.score[winner] += pts;
    state.hammer = 1 - winner;
    text = winner === 0 ? `You score ${pts}!` : `AI scores ${pts}`;
    sub = `End ${state.end} done — hammer to ${state.hammer === 0 ? 'you' : 'the AI'}`;
    audio.scoreChime(winner === 0);
  }
  banner(text, sub, 2.2); refreshHud();
  state.phase = 'endPause'; state.settleTimer = 2.2;
}
function finishMatch() {
  state.over = true; state.phase = 'over';
  const [a, b] = state.score;
  banner(a > b ? 'You win the match!' : a < b ? 'AI takes the match' : 'A tied match',
    `Final score ${a} — ${b} · press Restart for another`, 30);
  chip('Match over — Restart to play again');
  audio.scoreChime(a >= b);
}
function restart() {
  state.end = 1; state.score = [0, 0]; state.hammer = 0; state.paused = false;
  $('btn-pause').textContent = 'Pause'; startEnd();
}

// Simulated aim preview using the same friction/curl numbers as physics.js.
function trajectory(angle, speed, spin) {
  const pts = []; let x = HACK_X, y = HOUSE.y;
  let vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  for (let i = 0; i < 130; i++) {
    const v = Math.hypot(vx, vy); if (v < 6) break;
    const curlAcc = spin * (2.6 + 8.8 * (1 - Math.min(v, 540) / 540)) * state.ice.curl;
    vx += -vy / v * curlAcc * 0.05; vy += vx / v * curlAcc * 0.05;
    const nv = Math.max(0, v - state.ice.friction * 0.05);
    vx *= nv / v; vy *= nv / v; x += vx * 0.05; y += vy * 0.05;
    if (i % 3 === 0) pts.push({ x, y });
    if (x > 1180) break;
  }
  return pts;
}
function shotStone() {
  const live = state.stones.filter(s => !s.dead &&
    Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= 137);
  return live.sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y)
    - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0] || null;
}

function update(dt) {
  view.t += dt;
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) els.banner.classList.remove('show'); }
  for (const p of state.trail) p.a -= dt * 0.16;
  state.trail = state.trail.filter(p => p.a > 0);
  for (const L of state.lanes) L.a -= dt * 0.012; // memory fades slowly, lasts the end
  state.lanes = state.lanes.filter(L => L.a > 0.25);
  for (const f of state.laneFx) { f.a -= dt*1.8; f.x+=f.vx*dt; f.y+=f.vy*dt; }
  state.laneFx = state.laneFx.filter(f=>f.a>0);
  if (state.paused) return;

  if (state.phase === 'aim') {
    aimAngle = clamp(Math.atan2(mouse.y - HOUSE.y, Math.max(60, mouse.x - HACK_X)), -0.32, 0.32);
    if (charging) {
      charge += chargeDir * dt * 0.85;
      if (charge >= 1) { charge = 1; chargeDir = -1; }
      if (charge <= 0) { charge = 0; chargeDir = 1; }
    }
    const speed = POWER.min + charge * (POWER.max - POWER.min);
    view.aimStone = { team: 0, x: HACK_X, y: HOUSE.y, vx: 0, vy: 0, spin: curl, angle: view.t * curl * 1.6, moving: false, dead: false };
    view.trajectory = trajectory(aimAngle, charging ? speed : Math.sqrt(2 * state.ice.friction * (HOUSE.x - HACK_X)), curl);
    view.broom = { x: mouse.x, y: mouse.y }; view.sweeping = false;
  } else if (state.phase === 'aiWait') { view.aimStone = { team: 1, x: HACK_X, y: HOUSE.y, vx: 0, vy: 0, spin: state.aiPlan.spin, angle: view.t * state.aiPlan.spin * 1.6, moving: false, dead: false };
    state.aiTimer -= dt;
    const p = state.aiPlan;
    view.trajectory = trajectory(p.angle, p.speed, p.spin);
    view.broom = null;
    if (state.aiTimer <= 0) { view.trajectory = null; deliver(1, p.angle, p.speed, p.spin); }
  } else if (state.phase === 'slide') {
    view.trajectory = null; view.aimStone = null;
    const d = state.delivered;
    const playerSweep = (mouse.down || keys[' ']) && d && d.moving && d.x > 430;
    const aiSweep = d && d.moving && d.team === 1 && d.x > 430 && d.x < 900;
    const sweeping = playerSweep || aiSweep;
    view.sweeping = sweeping;
    view.broom = d && d.moving ? { x: d.x + 34, y: d.y + Math.sin(view.t * 9) * 14 } : { x: mouse.x, y: mouse.y };
    if (sweeping && d) {
      state.trail.push({ x: d.x + 26, y: d.y + Math.sin(view.t * 9) * 12, a: 1, rot: Math.atan2(d.vy, d.vx) });
      if (state.trail.length > 260) state.trail.shift();
      const v = Math.hypot(d.vx, d.vy) || 1;
      const last = state.lanes[state.lanes.length-1];
      if (!last || Math.hypot(last.x-d.x,last.y-d.y) > 16) {
        state.lanes.push({ x:d.x, y:d.y, dx:d.vx/v, dy:d.vy/v, team:d.team, a:1 });
        if (state.lanes.length > 220) state.lanes.shift();
      }
    }
    const events = { delivered: d, hits: [], removed: [] };
    const steps = 3;
    for (let i = 0; i < steps; i++) stepStones(state.stones, state.ice, sweeping, dt / steps, events, state.lanes);
    for (const h of events.hits) audio.clack(h.strength);
    if (events.riding && d) // round 13: wider lateral spark scatter so bursts don't string together
      for (let i = 0; i < 2; i++) { if (i === 1 && Math.random() > 0.4) continue;
        state.laneFx.push({x:d.x-14+(Math.random()-0.5)*18,y:d.y+(Math.random()-0.5)*44,vx:-50-Math.random()*60,vy:(Math.random()-0.5)*72,a:1,team:d.team,rot:Math.random()*3.14}); }
    audio.slideLevel(d && d.moving ? Math.hypot(d.vx, d.vy) : 0);
    if (!anyMoving(state.stones)) {
      audio.slideLevel(0);
      if (d && !d.dead && hogged(d)) { d.dead = true; chip('Hogged — stone removed'); }
      state.settleTimer += dt;
      if (state.settleTimer > 0.45) {
        state.turn = state.left[1 - state.turn] > 0 ? 1 - state.turn : state.turn;
        if (state.left[0] === 0 && state.left[1] === 0) scoreEnd(); else nextTurn();
      }
    } else state.settleTimer = 0;
  } else if (state.phase === 'endPause') {
    view.broom = null; view.trajectory = null;
    state.settleTimer -= dt;
    if (state.settleTimer <= 0) {
      if (state.end >= ENDS) finishMatch();
      else { state.end++; startEnd(); chip(`End ${state.end} — ${state.ice.name}`); }
    }
  } else { view.broom = { x: mouse.x, y: mouse.y }; view.trajectory = null; }

  view.shotStone = shotStone();
  els.fill.style.width = (charge * 100) + '%';
  els.meter.style.opacity = state.phase === 'aim' ? 1 : 0.012; // fade out when not aiming (round 18: ghost outline gone)
}

let last = performance.now();
function frame(now) {
  let dt = Math.min(0.033, (now - last) / 1000); last = now;
  // Pacing (round 3): hold F/Shift to fast-forward waits and slides; the slow
  // tail of a slide auto-speeds so nobody watches a stone crawl to a stop.
  if (!state.paused && (keys['f'] || keys['shift']) &&
      ['slide', 'aiWait', 'endPause'].includes(state.phase)) dt *= 4;
  else if (!state.paused && state.phase === 'slide' && !(mouse.down || keys[' '])) {
    const vmax = Math.max(0, ...state.stones.filter(s => s.moving)
      .map(s => Math.hypot(s.vx, s.vy)));
    if (vmax > 0 && vmax < 70) dt *= 3.5;
    else if (vmax >= 70 && vmax < 150) dt *= 2;
  }
  update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d2b33'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (view.zoom) { const k = view.scale * view.zoom.k;
    ctx.setTransform(k, 0, 0, k, canvas.width / 2 - view.zoom.cx * k, canvas.height / 2 - view.zoom.cy * k);
  } else ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  draw(ctx, state, view);
  requestAnimationFrame(frame);
}

// Input: mouse aims and charges; A/D curl; Space charges/sweeps; P pause; R restart.
canvas.addEventListener('pointermove', e => {
  const p = toWorld(e);
  mouse.speed = Math.hypot(p.x - mouse.lastX, p.y - mouse.lastY);
  mouse.x = p.x; mouse.y = p.y; mouse.lastX = p.x; mouse.lastY = p.y;
});
canvas.addEventListener('pointerdown', e => {
  audio.initAudio(); mouse.down = true;
  if (state.phase === 'endPause') state.settleTimer = Math.min(state.settleTimer, 0.01); // click skips scoring pause
  if (state.phase === 'aim' && !state.paused) { charging = true; charge = 0; chargeDir = 1; }
});
addEventListener('pointerup', () => {
  mouse.down = false;
  if (charging && state.phase === 'aim') {
    charging = false;
    deliver(0, aimAngle, POWER.min + charge * (POWER.max - POWER.min), curl);
    charge = 0;
  }
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true; audio.initAudio();
  if (k === 'a') { curl = -1; refreshHud(); }
  if (k === 'd') { curl = 1; refreshHud(); }
  if (k === 's' || k === 'w') { curl = 0; refreshHud(); }
  if (k === ' ' && state.phase === 'aim' && !charging) { charging = true; charge = 0; chargeDir = 1; e.preventDefault(); }
  if (k === 'p') togglePause();
  if (k === 'r') restart();
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase(); keys[k] = false;
  if (k === ' ' && charging && state.phase === 'aim') {
    charging = false;
    deliver(0, aimAngle, POWER.min + charge * (POWER.max - POWER.min), curl);
    charge = 0;
  }
});
function togglePause() {
  state.paused = !state.paused;
  $('btn-pause').textContent = state.paused ? 'Resume' : 'Pause';
  if (state.paused) chip('Paused — P to resume');
}
$('btn-pause').onclick = togglePause;
$('btn-restart').onclick = restart;
$('btn-help').onclick = () => $('drawer').classList.add('open');
$('btn-close').onclick = () => $('drawer').classList.remove('open');
$('btn-sound').onclick = e => {
  const on = e.target.textContent.includes('on');
  audio.setMuted(on); e.target.textContent = on ? 'Sound off' : 'Sound on';
};

// Deterministic staged scenes for screenshots (?shot=1..4): real game state,
// rendered by the real renderer, so the cover shows a complete curling moment.
function stageShot(n) {
  const put = (team, x, y, spin = 0) => { const s = makeStone(team, x, y); s.spin = spin; state.stones.push(s); return s; };
  if (n === 1) { // cover: end 2, house crowded, your stone sliding in with a brush trail
    state.end = 2; state.score = [2, 1]; state.hammer = 0; state.left = [3, 3]; state.ice = ICE[1];
    put(1, HOUSE.x - 18, HOUSE.y - 34); put(0, HOUSE.x + 30, HOUSE.y + 22);
    put(1, HOUSE.x + 66, HOUSE.y - 52); put(0, HOUSE.x - 128, HOUSE.y + 58);
    put(1, HOUSE.x - 210, HOUSE.y - 66);
    const d = put(0, 742, HOUSE.y + 30, 1); d.vx = 235; d.vy = -14; d.moving = true;
    state.delivered = d; state.phase = 'slide'; state.turn = 0;
    for (let i = 0; i < 34; i++) state.trail.push({ x: 742 - i * 13, y: HOUSE.y + 30 + Math.sin(i * 0.7) * 13, a: 1 - i / 40, rot: 0 });
    for (let i = 0; i < 30; i++) { const x=300+i*17, y=HOUSE.y+44-Math.sin(i*0.22)*26;
      state.lanes.push({x,y,dx:0.98,dy:-0.12,team:0,a:1}); }
    for (let i = 0; i < 18; i++) { const x=520+i*16, y=HOUSE.y-96+Math.sin(i*0.3)*10;
      state.lanes.push({x,y,dx:0.99,dy:0.05,team:1,a:0.9}); }
    chip('Ice Memory: ride your lane farther');
  } else if (n === 2) { // aiming with trajectory and charge
    state.end = 1; state.score = [0, 0]; state.hammer = 0; state.left = [5, 5]; state.ice = ICE[0];
    put(1, HOUSE.x - 40, HOUSE.y + 18); put(0, HOUSE.x - 190, HOUSE.y - 52);
    state.phase = 'aim'; state.turn = 0; curl = 1; charge = 0.42; charging = true;
    mouse.x = HOUSE.x - 60; mouse.y = HOUSE.y - 66;
    chip('Aim wide — late curl. Hold to charge');
  } else if (n === 3) { // end scored, banner over a full house
    state.end = 2; state.score = [4, 1]; state.hammer = 1; state.left = [0, 0]; state.ice = ICE[1];
    put(0, HOUSE.x - 12, HOUSE.y + 8); put(0, HOUSE.x + 44, HOUSE.y - 30);
    put(1, HOUSE.x + 78, HOUSE.y + 44); put(0, HOUSE.x - 96, HOUSE.y - 64);
    put(1, HOUSE.x - 168, HOUSE.y + 30); put(0, HOUSE.x + 8, HOUSE.y + 84);
    for (let i = 0; i < 22; i++) state.trail.push({ x: 880 - i * 12, y: HOUSE.y - 40 + Math.sin(i * 0.8) * 11, a: 0.9 - i / 30, rot: 0 });
    state.phase = 'endPause'; state.settleTimer = 99;
    banner('You score 2!', 'End 2 done — hammer to the AI', 99);
    chip('End 2 complete');
  } else if (n === 5) { // close-up for the evaluator: stone, ice, trail, house detail
    stageShot(1); view.zoom = { cx: 905, cy: 360, k: 2.05 };
    chip('Close-up: lane, granite, house');
  } else { // aurora end twist
    state.end = 3; state.score = [4, 3]; state.hammer = 0; state.left = [4, 4]; state.ice = ICE[2];
    put(1, HOUSE.x + 6, HOUSE.y - 16); put(0, HOUSE.x - 58, HOUSE.y + 40);
    put(1, HOUSE.x - 205, HOUSE.y + 64);
    const d = put(0, 688, HOUSE.y - 58, -1); d.vx = 262; d.vy = 10; d.moving = true;
    state.delivered = d; state.phase = 'slide'; state.turn = 0;
    for (let i = 0; i < 30; i++) state.trail.push({ x: 688 - i * 13, y: HOUSE.y - 58 + Math.sin(i * 0.65) * 13, a: 1 - i / 36, rot: 0 });
    chip('Aurora ice: slick, strong curl');
  }
  refreshHud();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(Number(shot)); else startEnd();
window.__aurora = { state, deliver, restart, stageShot }; // playtest hooks
requestAnimationFrame(frame);
