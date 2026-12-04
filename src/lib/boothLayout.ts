import type { BoothTemplate } from "./templatesData";

export type BoothMode = "solo" | "duo" | "squad";
export type PeopleCount = 1 | 2 | 3 | 4;

export interface BoothSlot {
  /** 0-based person index who poses in this cell */
  person: number;
  /** 0-based pose number for that person */
  pose: number;
}

export interface BoothPlan {
  cols: number;
  rows: number;
  /** Cell aspect ratio (width / height) */
  cellAspect: number;
  slots: BoothSlot[];
  people: PeopleCount;
}

export function peopleForMode(mode: BoothMode, squadSize: 3 | 4): PeopleCount {
  if (mode === "solo") return 1;
  if (mode === "duo") return 2;
  return squadSize;
}

export const PERSON_LABELS = ["Orang 1", "Orang 2", "Orang 3", "Orang 4"] as const;

function build(cols: number, rows: number, order: number[], cellAspect = 4 / 3, people: PeopleCount): BoothPlan {
  const seen: Record<number, number> = {};
  const slots = order.map((person) => {
    const pose = seen[person] ?? 0;
    seen[person] = pose + 1;
    return { person, pose };
  });
  return { cols, rows, cellAspect, slots, people };
}

/**
 * Decides how many cells a frame has and who poses in each, for every
 * template layout and group size.
 *
 * - Strip: solo keeps the template's 3/4 poses; duo = 4 cells (2 per person,
 *   person 1 on top, person 2 below); squad = one row per person with 2 poses.
 * - Instant polaroid: everyone side by side in one photo area (4 people = 2x2).
 * - Instant grid: 2x2 for 1/2/4 people, 3x2 for 3 people (2 poses each).
 */
export function planBoothLayout(layout: BoothTemplate["layout"], people: PeopleCount): BoothPlan {
  if (layout === "strip3" || layout === "strip4") {
    if (people === 1) return build(1, layout === "strip3" ? 3 : 4, layout === "strip3" ? [0, 0, 0] : [0, 0, 0, 0], 4 / 3, 1);
    if (people === 2) return build(1, 4, [0, 0, 1, 1], 4 / 3, 2);
    if (people === 3) return build(2, 3, [0, 0, 1, 1, 2, 2], 1, 3);
    return build(2, 4, [0, 0, 1, 1, 2, 2, 3, 3], 1, 4);
  }
  if (layout === "polaroid") {
    if (people === 1) return build(1, 1, [0], 1, 1);
    if (people === 2) return build(2, 1, [0, 1], 3 / 4, 2);
    if (people === 3) return build(3, 1, [0, 1, 2], 3 / 5, 3);
    return build(2, 2, [0, 1, 2, 3], 1, 4);
  }
  // grid2x2
  if (people === 1) return build(2, 2, [0, 0, 0, 0], 1, 1);
  if (people === 2) return build(2, 2, [0, 1, 0, 1], 1, 2);
  if (people === 3) return build(3, 2, [0, 1, 2, 0, 1, 2], 1, 3);
  return build(2, 2, [0, 1, 2, 3], 1, 4);
}
