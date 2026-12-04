import { describe, expect, it } from "vitest";
import { planBoothLayout } from "@/lib/boothLayout";
import {
  joinVerdict,
  normalizeRoomCode,
  photosForPlan,
  roomStatus,
  shotsForRoom,
  sortPeers,
} from "@/lib/booth/roomLogic";

describe("booth room rules", () => {
  it("shows the four waiting messages from what the friend is doing", () => {
    expect(roomStatus([])).toBe("waiting");
    expect(roomStatus(["style"])).toBe("choosing");
    expect(roomStatus(["preparing"])).toBe("getting-ready");
    expect(roomStatus(["ready"])).toBe("ready");
  });
  it("is not ready until every friend is ready", () => {
    expect(roomStatus(["ready", "preparing"])).toBe("getting-ready");
    expect(roomStatus(["ready", "style", "ready"])).toBe("choosing");
    expect(roomStatus(["ready", "result"])).toBe("getting-ready");
  });
  it("rejects a code nobody is hosting and a booth that is already full", () => {
    expect(joinVerdict([])).toBe("not-found");
    expect(joinVerdict([{ mode: "duo" }])).toBe("ok");
    expect(joinVerdict([{ mode: "duo" }, { mode: "duo" }])).toBe("full");
    expect(joinVerdict([{ mode: "squad" }, { mode: "squad" }, { mode: "squad" }])).toBe("ok");
    expect(joinVerdict(Array.from({ length: 4 }, () => ({ mode: "squad" as const })))).toBe("full");
  });
  it("reads a booth code from typing or from a pasted invite link", () => {
    expect(normalizeRoomCode(" k8x4p2 ")).toBe("K8X4P2");
    expect(normalizeRoomCode("https://sebingkai.app/booths?code=K8X4P2")).toBe("K8X4P2");
    expect(normalizeRoomCode("K8X")).toBeNull();
  });
  it("puts each person's own snaps in their cells of a duo strip", () => {
    const plan = planBoothLayout("strip3", 2);
    expect(photosForPlan(plan, [["a1", "a2"], ["b1", "b2"]])).toEqual(["a1", "a2", "b1", "b2"]);
  });
  it("reuses the last snap when a frame needs more poses than were taken", () => {
    const plan = planBoothLayout("strip4", 1);
    expect(photosForPlan(plan, [["a1", "a2"]])).toEqual(["a1", "a2", "a2", "a2"]);
  });
  it("takes as many snaps as the frame that needs the most", () => {
    expect(shotsForRoom([1, 2])).toBe(2);
    expect(shotsForRoom([])).toBe(1);
  });
  it("orders people the same way on every device", () => {
    const list = [{ id: "b", joinedAt: 5 }, { id: "a", joinedAt: 5 }, { id: "z", joinedAt: 1 }];
    expect(sortPeers(list).map((p) => p.id)).toEqual(["z", "a", "b"]);
  });
});
