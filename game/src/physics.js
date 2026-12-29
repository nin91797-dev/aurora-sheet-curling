// Stone physics: friction decay, late curl, sweeping, equal-mass collisions.
import { SHEET, HOG_X, BACK_X, STONE_R, SWEEP, RESTITUTION } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28,
           moving: false, dead: false, touched: false };
}

// Advance every stone one fixed step. `sweeping` applies to the delivered stone.
// Ice Memory (round 6, original mechanic): a swept lane stays on the sheet.
// Riding your own glowing lane cuts friction and gently steers you along it;
// crossing the opponent's lane roughs the ice and slows you. Sweep to lay a
// road for your next stone — or to spoil theirs.
export function laneAt(lanes, s) {
  let best=null,bd=26;
  for (const L of lanes||[]) { const d=Math.hypot(L.x-s.x,L.y-s.y); if(d<bd){bd=d;best=L;} }
  return best;
}
export function stepStones(stones, ice, sweeping, dt, events, lanes=[]) {
  for (const s of stones) {
    if (s.dead) continue;
    const v = Math.hypot(s.vx, s.vy);
    if (v <= 0) { s.moving = false; continue; }
    s.moving = true;
    const isDelivered = s === events.delivered;
    const lane = isDelivered ? laneAt(lanes, s) : null;
    const onOwn = lane && lane.team === s.team, onFoe = lane && lane.team !== s.team;
    if (onOwn) { s.riding = true; events.riding = true;
      // steer velocity toward lane direction (memory guides the stone)
      const sp=v, tx=lane.dx*sp, ty=lane.dy*sp, k=Math.min(1, dt*1.6);
      s.vx += (tx-s.vx)*k*0.35; s.vy += (ty-s.vy)*k*0.35;
    } else s.riding = false;
    const fric = ice.friction * (isDelivered && sweeping ? SWEEP.friction : 1)
      * (onOwn ? 0.62 : onFoe ? 1.3 : 1);
    // Curl bends late: lateral acceleration grows as the stone slows.
    const curlAcc = s.spin * (2.6 + 8.8 * (1 - Math.min(v, 540) / 540)) * ice.curl
      * (isDelivered && sweeping ? SWEEP.curl : 1);
    const px = -s.vy / v, py = s.vx / v; // perpendicular, spin sign picks the side
    s.vx += px * curlAcc * dt; s.vy += py * curlAcc * dt;
    const nv = Math.max(0, v - fric * dt);
    const scale = v > 0 ? nv / v : 0;
    s.vx *= scale; s.vy *= scale;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (nv < 4) { s.vx = 0; s.vy = 0; s.moving = false; }
  }
  collide(stones, events);
  for (const s of stones) {
    if (s.dead || s.moving) continue;
    if (s.x - STONE_R > BACK_X || s.y < SHEET.y0 - 6 || s.y > SHEET.y1 + 6 || s.x < SHEET.x0 - 30) {
      s.dead = true; events.removed.push(s);
    }
  }
}

function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.dead || b.dead) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn >= 0) continue;
    const impulse = -(1 + RESTITUTION) * vn / 2; // equal mass
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    a.touched = b.touched = true;
    events.hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, -vn / 260) });
  }
}

// A delivered stone that never reaches the far hog line (and hit nothing) is hogged.
export function hogged(stone) {
  return !stone.touched && stone.x + STONE_R < HOG_X;
}

export function anyMoving(stones) { return stones.some(s => !s.dead && s.moving); }
