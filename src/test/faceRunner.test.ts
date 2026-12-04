import { describe, expect, it } from "vitest";
import { collides, scoreFor, speedAt } from "@/lib/game/faceRunner";

describe("faceRunner rules", () => {
  it("detects real overlaps but forgives a near-miss", () => {
    expect(collides({ x: 0, y: 0, w: 48, h: 48 }, { x: 30, y: 30, w: 30, h: 30 })).toBe(true);
    expect(collides({ x: 0, y: 0, w: 48, h: 48 }, { x: 44, y: 0, w: 30, h: 30 })).toBe(false);
  });
  it("scores distance plus cleared obstacles", () => {
    expect(scoreFor(1000, 2)).toBe(150);
  });
  it("speeds up and caps", () => {
    expect(speedAt(0)).toBe(360);
    expect(speedAt(1e9)).toBe(780);
  });
});
