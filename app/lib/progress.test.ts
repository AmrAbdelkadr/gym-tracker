import { describe, expect, it } from "vitest";
import { bestKg, compareSet, isPersonalRecord, previousBests } from "./progress";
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
