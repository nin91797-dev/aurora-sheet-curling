// AI skip: reads the house, picks draw / take-out / guard, solves weight from
// the measured friction, then adds medium human error.
import { HOUSE, HACK_X, STONE_R } from './config.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// Speed that arrives at distance d with residual speed `arrive`.
const weightFor = (d, friction, arrive = 0) => Math.sqrt(arrive * arrive + 2 * friction * d);

export function planShot(state) {
  const ice = state.ice;
  const live = state.stones.filter(s => !s.dead);
  const mine = live.filter(s => s.team === 1), theirs = live.filter(s => s.team === 0);
  const inHouse = s => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= 120 + STONE_R;
  const shot = theirs.filter(inHouse).sort((a, b) =>
    Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0];
  const myBest = mine.filter(inHouse).sort((a, b) =>
    Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y))[0];
  const stonesLeft = state.left[1];
  let target, arrive = 0, kind = 'draw';

  if (shot && (!myBest || Math.hypot(shot.x - HOUSE.x, shot.y - HOUSE.y)
      < Math.hypot(myBest.x - HOUSE.x, myBest.y - HOUSE.y))) {
    // Take out their shot stone, aiming a touch wide of centre for the roll.
    kind = 'take-out'; target = { x: shot.x, y: shot.y }; arrive = 150;
  } else if (myBest && stonesLeft > 1 && Math.random() < 0.45) {
    kind = 'guard';
    target = { x: HOUSE.x - 215, y: HOUSE.y + (myBest.y > HOUSE.y ? 46 : -46) };
  } else {
    kind = 'draw';
    const spread = myBest ? 52 : 26;
    target = { x: HOUSE.x + gauss() * spread, y: HOUSE.y + gauss() * spread };
  }
  const ownLane = (state.lanes||[]).filter(L=>L.team===1);
  if (ownLane.length > 8 && kind === 'draw') {
    kind = 'memory-lane draw';
    const end = ownLane[ownLane.length-1];
    target = { x: Math.min(end.x + 130, HOUSE.x), y: end.y + (HOUSE.y-end.y)*0.55 };
  }
  const dx = target.x - HACK_X, dy = target.y - HOUSE.y;
  const d = Math.hypot(dx, dy);
  const spin = dy > 12 ? 1 : dy < -12 ? -1 : (Math.random() < 0.5 ? 1 : -1);
  // Compensate the late curl: aim off-line by roughly half the expected bend.
  const bend = 30 * ice.curl * (kind === 'take-out' ? 0.45 : 1);
  const aimY = target.y - spin * bend;
  const angle = Math.atan2(aimY - HOUSE.y, dx) + gauss() * 0.0061; // sigma ~0.35 deg
  const speed = weightFor(d, ice.friction, arrive) * (kind==='memory-lane draw' ? 0.93 : 1) * (1 + gauss() * 0.018); // lane carries it
  return { angle, speed, spin, kind, target };
}
