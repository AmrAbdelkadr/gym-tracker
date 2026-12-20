import { describe, expect, it } from "vitest";
import {
  bestKg,
  compareSet,
  exerciseProgress,
  exercisesWithData,
  isPersonalRecord,
  previousBests,
} from "./progress";
import type { WorkoutLog } from "./storage";

const set = (kg: string, reps: string) => ({ kg, reps });

describe("compareSet", () => {
  it("compares weight first", () => {
    expect(compareSet(set("62.5", "5"), set("60", "8"))).toBe("up");
    expect(compareSet(set("57.5", "10"), set("60", "6"))).toBe("down");
  });

  it("uses reps when the weight is the same", () => {
    expect(compareSet(set("60", "7"), set("60", "6"))).toBe("up");
    expect(compareSet(set("60", "5"), set("60", "6"))).toBe("down");
    expect(compareSet(set("60", "6"), set("60", "6"))).toBe("same");
  });

  it("compares reps-only sets like planks", () => {
    expect(compareSet(set("", "50"), set("", "45"))).toBe("up");
  });

  it("returns null until both sets have reps", () => {
    expect(compareSet(set("60", ""), set("60", "6"))).toBeNull();
    expect(compareSet(set("60", "6"), undefined)).toBeNull();
    expect(compareSet(undefined, set("60", "6"))).toBeNull();
    expect(compareSet(set("60", "abc"), set("60", "6"))).toBeNull();
  });
});

describe("bestKg", () => {
  it("returns the heaviest weight", () => {
    expect(bestKg([set("60", "6"), set("62.5", "4")])).toBe(62.5);
  });

  it("returns null when no set has a weight", () => {
    expect(bestKg([set("", "45")])).toBeNull();
    expect(bestKg(undefined)).toBeNull();
  });
});

describe("previousBests + isPersonalRecord", () => {
  const logs: WorkoutLog[] = [
    { date: "2026-12-10", workoutId: "upper", exercises: { "Lateral raise": [set("8", "15")], "Bench press": [set("60", "6")] } },
    { date: "2026-12-17", workoutId: "push", exercises: { "Lateral raise": [set("10", "12")] } },
    { date: "2026-12-20", workoutId: "upper", exercises: { "Bench press": [set("80", "3")] } }, // today: excluded
  ];
  const bests = previousBests(logs, "2026-12-20");

  it("finds the best per exercise across workouts, before the given date", () => {
    expect(bests.get("Lateral raise")).toBe(10);
    expect(bests.get("Bench press")).toBe(60);
  });

  it("is a PR only when it beats an earlier best", () => {
    expect(isPersonalRecord([set("62.5", "5")], bests.get("Bench press"))).toBe(true);
    expect(isPersonalRecord([set("60", "8")], bests.get("Bench press"))).toBe(false);
    expect(isPersonalRecord([set("100", "1")], bests.get("Squat"))).toBe(false); // first time
    expect(isPersonalRecord([set("", "")], bests.get("Bench press"))).toBe(false);
  });
});

describe("exerciseProgress", () => {
  it("returns the top kg per date, oldest first, merging the same day", () => {
    const logs: WorkoutLog[] = [
      { date: "2026-12-17", workoutId: "push", exercises: { "Lateral raise": [set("10", "12")] } },
      { date: "2026-12-10", workoutId: "upper", exercises: { "Lateral raise": [set("8", "15"), set("9", "12")] } },
      { date: "2026-12-17", workoutId: "upper", exercises: { "Lateral raise": [set("12", "8")] } },
      { date: "2026-12-12", workoutId: "upper", exercises: { "Lateral raise": [set("", "")] } }, // empty: skipped
    ];
    expect(exerciseProgress(logs, "Lateral raise")).toEqual({
      unit: "kg",
      points: [
        { date: "2026-12-10", value: 9 },
        { date: "2026-12-17", value: 12 },
      ],
    });
  });

  it("uses reps for exercises that are never weighted", () => {
    const logs: WorkoutLog[] = [
      { date: "2026-12-11", workoutId: "lower", exercises: { Plank: [set("", "45"), set("", "50")] } },
    ];
    expect(exerciseProgress(logs, "Plank")).toEqual({ unit: "reps", points: [{ date: "2026-12-11", value: 50 }] });
  });

  it("is empty for an exercise that was never logged", () => {
    expect(exerciseProgress([], "Squat").points).toEqual([]);
  });
});

describe("exercisesWithData", () => {
  const logs: WorkoutLog[] = [
    {
      date: "2026-12-10",
      workoutId: "upper",
      exercises: { "Biceps curl": [set("12", "12")], "Bench press": [set("60", "6")], Unlogged: [set("", "")], "Old move": [set("20", "10")] },
    },
  ];

  it("lists logged exercises in program order, then the rest alphabetically", () => {
    expect(exercisesWithData(logs, ["Bench press", "Squat", "Biceps curl", "Bench press"])).toEqual([
      "Bench press",
      "Biceps curl",
      "Old move",
    ]);
  });
});
