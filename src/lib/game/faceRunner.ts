/** Pure rules for "Grin Runner", the jump-the-obstacles face runner. */
export const GROUND_Y = 260;
export const PLAYER_SIZE = 48;
export const PLAYER_X = 90;
export const GRAVITY = 2400;
export const JUMP_VELOCITY = -820;
export const MAX_JUMPS = 2;

export type ObstacleKind = "spike" | "block" | "drone";
export interface Obstacle { kind: ObstacleKind; x: number; y: number; w: number; h: number; passed?: boolean }
export interface Box { x: number; y: number; w: number; h: number }

/** Speed (px/s) ramps with distance and caps so the game stays playable. */
export function speedAt(distance: number) {
  return Math.min(780, 360 + distance * 0.02);
}

/** Overlap test with a forgiving inset so near-misses feel fair. */
export function collides(a: Box, b: Box, inset = 6) {
  return a.x + inset < b.x + b.w && a.x + a.w - inset > b.x && a.y + inset < b.y + b.h && a.y + a.h - inset > b.y;
}

/** Score: one point per 10px travelled plus 25 per obstacle cleared. */
export function scoreFor(distance: number, cleared: number) {
  return Math.floor(distance / 10) + cleared * 25;
}

export function makeObstacle(x: number, rng: () => number = Math.random): Obstacle {
  const r = rng();
  if (r < 0.45) {
    const w = 28 + Math.floor(rng() * 3) * 22;
    return { kind: "spike", x, y: GROUND_Y - 34, w, h: 34 };
  }
  if (r < 0.8) {
    const h = 40 + Math.floor(rng() * 40);
    return { kind: "block", x, y: GROUND_Y - h, w: 34, h };
  }
  return { kind: "drone", x, y: GROUND_Y - 120 - Math.floor(rng() * 30), w: 44, h: 26 };
}
