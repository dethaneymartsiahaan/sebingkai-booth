import type { BoothMode, BoothPlan } from "@/lib/boothLayout";

/** What a person in the room is doing right now, shared with everyone else. */
export type PeerStage = "knocking" | "style" | "preparing" | "ready" | "result";

export interface PeerInfo {
  id: string;
  joinedAt: number;
  stage: PeerStage;
  mode: BoothMode;
  /** How many snaps this person's chosen frame needs. */
  poses: number;
  bgId: string;
  bgAt: number;
  /** this person's own Karya Pengguna designs, shared so friends can pick them */
  designs?: unknown[];
}

export type RoomEvent =
  | { t: "shoot"; shots: number }
  | { t: "retake" };

export type RoomStatus = "waiting" | "choosing" | "getting-ready" | "ready";

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  waiting: "Menunggu teman bergabung…",
  choosing: "Teman sedang memilih strip…",
  "getting-ready": "Teman sedang bersiap…",
  ready: "Siap jepret!",
};

export const ROOM_CODE_LENGTH = 6;

/** Accepts a typed code or a pasted invite link and returns the clean code, or null. */
export function normalizeRoomCode(input: string): string | null {
  const fromLink = /[?&]code=([A-Za-z0-9]+)/.exec(input);
  const raw = (fromLink?.[1] ?? input).toUpperCase().replace(/[^A-Z0-9]/g, "");
  return raw.length === ROOM_CODE_LENGTH ? raw : null;
}

export function capacityFor(mode: BoothMode): number {
  if (mode === "solo") return 1;
  return mode === "duo" ? 2 : 4;
}

export type JoinVerdict = "ok" | "not-found" | "full";

/** Decides whether someone holding a code may enter, from who is already inside. */
export function joinVerdict(others: Pick<PeerInfo, "mode">[]): JoinVerdict {
  const first = others[0];
  if (!first) return "not-found";
  return others.length >= capacityFor(first.mode) ? "full" : "ok";
}

/** The message shown in the middle of the camera, from what the others are doing. */
export function roomStatus(otherStages: PeerStage[]): RoomStatus {
  if (otherStages.length === 0) return "waiting";
  if (otherStages.includes("style")) return "choosing";
  if (otherStages.some((s) => s !== "ready")) return "getting-ready";
  return "ready";
}

/** Same order on every device: who came first, then id. */
export function sortPeers<T extends { id: string; joinedAt: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
}

export function posesNeeded(plan: BoothPlan): number {
  return plan.slots.reduce((max, s) => Math.max(max, s.pose + 1), 1);
}

/** One snap captures everyone, so a session takes as many snaps as the hungriest frame needs. */
export function shotsForRoom(poses: number[]): number {
  return Math.max(1, ...poses);
}

/**
 * Lays per-person, per-snap pictures into the frame's cells.
 * A missing person or snap falls back to the nearest one taken.
 */
export function photosForPlan<T>(plan: BoothPlan, cells: T[][]): T[] {
  const out: T[] = [];
  for (const slot of plan.slots) {
    const person = cells[Math.min(slot.person, cells.length - 1)] ?? [];
    const shot = person[Math.min(slot.pose, person.length - 1)];
    if (shot !== undefined) out.push(shot);
  }
  return out;
}
