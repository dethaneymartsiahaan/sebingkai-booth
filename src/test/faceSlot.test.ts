import { describe, expect, it } from "vitest";
import { spinReels } from "@/lib/game/faceSlot";

describe("spinReels", () => {
  it("never uses one photo for all three bands when there are 2+ photos", () => {
    expect(spinReels(3, () => 0)).toEqual([0, 0, 1]);
  });
  it("uses the only photo when there is one", () => {
    expect(spinReels(1, () => 0.9)).toEqual([0, 0, 0]);
  });
  it("returns nothing with no photos", () => {
    expect(spinReels(0)).toEqual([]);
  });
});
