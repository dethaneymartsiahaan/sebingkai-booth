import { describe, expect, it } from "vitest";
import { planBoothLayout } from "@/lib/boothLayout";

describe("booth frame layout per group size", () => {
  it("duo strip has 4 photos: person 1 on top two, person 2 on bottom two", () => {
    expect(planBoothLayout("strip3", 2).slots.map((s) => s.person)).toEqual([0, 0, 1, 1]);
  });
  it("squad of 3 strip gives every person 2 poses", () => {
    expect(planBoothLayout("strip4", 3).slots.map((s) => s.person)).toEqual([0, 0, 1, 1, 2, 2]);
  });
  it("squad of 4 polaroid puts everyone in a 2x2 frame", () => {
    const p = planBoothLayout("polaroid", 4);
    expect([p.cols, p.rows, p.slots.length]).toEqual([2, 2, 4]);
  });
  it("solo strip keeps the template pose count", () => {
    expect(planBoothLayout("strip3", 1).slots.length).toBe(3);
  });
});
