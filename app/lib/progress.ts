// Pure functions that compare today's sets with earlier ones. No React, no storage.
import type { SetEntry, WorkoutLog } from "./storage";

export type Trend = "up" | "same" | "down";

// "" or junk -> null, "62.5" -> 62.5
function toNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// Weight decides first; reps break a tie. Returns null unless both sets have
// something to compare (a set with only reps, like a plank, compares on reps).
export function compareSet(today: SetEntry | undefined, last: SetEntry | undefined): Trend | null {
  if (!today || !last) return null;
  const todayReps = toNumber(today.reps);
  const lastReps = toNumber(last.reps);
  if (todayReps === null || lastReps === null) return null;

  const todayKg = toNumber(today.kg) ?? 0;
  const lastKg = toNumber(last.kg) ?? 0;
  const diff = todayKg !== lastKg ? todayKg - lastKg : todayReps - lastReps;
  return diff > 0 ? "up" : diff < 0 ? "down" : "same";
}

// Heaviest kg among some sets, or null if none has a weight
export function bestKg(sets: SetEntry[] | undefined): number | null {
  const weights = (sets ?? [])
    .map((set) => toNumber(set?.kg ?? ""))
    .filter((kg): kg is number => kg !== null && kg > 0);
  return weights.length > 0 ? Math.max(...weights) : null;
}

// Heaviest kg per exercise name across all sessions before `beforeDate`
// (any workout: the same exercise can appear in several workouts).
export function previousBests(logs: WorkoutLog[], beforeDate: string): Map<string, number> {
  const bests = new Map<string, number>();
  for (const log of logs) {
    if (log.date >= beforeDate) continue;
    for (const [exercise, sets] of Object.entries(log.exercises)) {
      const kg = bestKg(sets);
      if (kg !== null && kg > (bests.get(exercise) ?? 0)) bests.set(exercise, kg);
    }
  }
  return bests;
}

// A PR needs an earlier best to beat, so the first session ever never counts.
export function isPersonalRecord(todaySets: SetEntry[] | undefined, previousBest: number | undefined): boolean {
  const today = bestKg(todaySets);
  return today !== null && previousBest !== undefined && today > previousBest;
}
