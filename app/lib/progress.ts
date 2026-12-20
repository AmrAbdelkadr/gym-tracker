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

// --- Progress over time (for the progress page) ---

export type ProgressPoint = { date: string; value: number };
export type ExerciseProgress = { unit: "kg" | "reps"; points: ProgressPoint[] };

// Most reps among some sets, or null if none has reps
function bestReps(sets: SetEntry[] | undefined): number | null {
  const reps = (sets ?? [])
    .map((set) => toNumber(set?.reps ?? ""))
    .filter((r): r is number => r !== null && r > 0);
  return reps.length > 0 ? Math.max(...reps) : null;
}

// One point per date: the heaviest kg that day, oldest first. Exercises that are
// never weighted (planks, carries) use the most reps instead.
export function exerciseProgress(logs: WorkoutLog[], exercise: string): ExerciseProgress {
  const sessions = logs.filter((log) => log.exercises[exercise]);
  const unit = sessions.some((log) => bestKg(log.exercises[exercise]) !== null) ? "kg" : "reps";
  const measure = unit === "kg" ? bestKg : bestReps;

  // The same exercise can be in two workouts on one day: keep the better one
  const byDate = new Map<string, number>();
  for (const log of sessions) {
    const value = measure(log.exercises[exercise]);
    if (value !== null && value > (byDate.get(log.date) ?? -Infinity)) byDate.set(log.date, value);
  }
  const points = [...byDate]
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { unit, points };
}

// Exercises with at least one logged value: `preferredOrder` first (your program),
// then anything else that was saved, alphabetically.
export function exercisesWithData(logs: WorkoutLog[], preferredOrder: string[]): string[] {
  const logged = new Set<string>();
  for (const log of logs) {
    for (const [name, sets] of Object.entries(log.exercises)) {
      if (bestKg(sets) !== null || bestReps(sets) !== null) logged.add(name);
    }
  }
  const ordered = [...new Set(preferredOrder)].filter((name) => logged.has(name));
  const extra = [...logged].filter((name) => !ordered.includes(name)).sort();
  return [...ordered, ...extra];
}
