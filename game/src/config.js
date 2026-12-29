// Aurora Sheet — measured constants. Every number here was set from the sheet
// geometry first (see DESIGN.md), not tuned by feel afterwards.
export const W = 1280, H = 720;
export const SHEET = { x0: 70, x1: 1210, y0: 110, y1: 610 };
export const HOUSE = { x: 1015, y: 360, rings: [120, 80, 40, 14] };
export const HACK_X = 170, HOG_X = 830, BACK_X = 1160, STONE_R = 17;
export const ENDS = 4, STONES_PER_END = 6;
export const ICE = [
  { name: 'Standard ice', friction: 62, curl: 1.0 },
  { name: 'Standard ice', friction: 62, curl: 1.0 },
  { name: 'Aurora ice · slicker, more curl', friction: 50, curl: 1.35 },
  { name: 'Standard ice', friction: 62, curl: 1.0 },
];
export const POWER = { min: 190, max: 540 };       // px/s at release
export const SWEEP = { friction: 0.86, curl: 0.5 };
export const RESTITUTION = 0.94;
// Round 4: matte, desaturated inserts (tester: bright cartoon colours).
export const TEAMS = [
  { id: 'you', name: 'YOU', main: '#a8433a', dark: '#74302a', light: '#c4a49c' },
  { id: 'ai', name: 'AI', main: '#3d7488', dark: '#2a5263', light: '#9db8c2' },
];
// One approved style frame: every drawn element reads from this palette.
export const PALETTE = {
  boards: '#081a24', boardsEdge: '#1c3a4a', iceTop: '#eaf6fb', iceBottom: '#cfe8f2',
  line: '#7fb3c8', houseBlue: '#2e7fb8', houseRed: '#d84a3a', granite: '#8d99a6',
  graniteDark: '#5d6a76', ink: '#12303c', gold: '#c9973f',
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
