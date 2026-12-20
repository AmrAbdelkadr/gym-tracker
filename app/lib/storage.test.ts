import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteWorkout,
  exportBackup,
  getAllWorkoutLogs,
  getLastWorkoutLog,
  importBackup,
  saveWorkout,
  todayDate,
  type WorkoutLog,
} from "./storage";

const bench = (kg: string, reps: string): WorkoutLog["exercises"] => ({
  "Bench press": [{ kg, reps }],
});

beforeEach(() => {
  localStorage.clear();
  // Freeze "today" at 20 Dec 2026, 1 a.m. local time
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 20, 1, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("todayDate", () => {
  it("uses the local date, even just after midnight", () => {
    expect(todayDate()).toBe("2026-12-20");
  });
});

describe("saveWorkout + getAllWorkoutLogs", () => {
  it("stores one entry per date and workout", () => {
    saveWorkout({ date: "2026-12-18", workoutId: "upper", exercises: bench("60", "6") });
    saveWorkout({ date: "2026-12-18", workoutId: "lower", exercises: { Squat: [{ kg: "80", reps: "6" }] } });
    expect(localStorage.getItem("gym-tracker:log:2026-12-18:upper")).not.toBeNull();
    expect(getAllWorkoutLogs()).toHaveLength(2);
  });

  it("sorts newest first and skips sessions with nothing filled in", () => {
    saveWorkout({ date: "2026-12-10", workoutId: "upper", exercises: bench("55", "6") });
    saveWorkout({ date: "2026-12-17", workoutId: "upper", exercises: bench("60", "6") });
    saveWorkout({ date: "2026-12-19", workoutId: "upper", exercises: bench("", "") });
    expect(getAllWorkoutLogs().map((log) => log.date)).toEqual(["2026-12-17", "2026-12-10"]);
  });

  it("ignores keys that aren't ours and corrupt entries", () => {
    localStorage.setItem("something-else", "hello");
    localStorage.setItem("gym-tracker:log:2026-12-01:upper", "{not json");
    expect(getAllWorkoutLogs()).toEqual([]);
  });
});

describe("deleteWorkout", () => {
  it("removes only the given date + workout", () => {
    saveWorkout({ date: "2026-12-18", workoutId: "upper", exercises: bench("60", "6") });
    saveWorkout({ date: "2026-12-18", workoutId: "lower", exercises: { Squat: [{ kg: "80", reps: "6" }] } });
    saveWorkout({ date: "2026-12-19", workoutId: "upper", exercises: bench("62.5", "6") });

    deleteWorkout("2026-12-18", "upper");
    expect(getAllWorkoutLogs().map((log) => `${log.date}:${log.workoutId}`)).toEqual([
      "2026-12-19:upper",
      "2026-12-18:lower",
    ]);
  });

  it("does nothing for a session that isn't saved", () => {
    saveWorkout({ date: "2026-12-18", workoutId: "upper", exercises: bench("60", "6") });
    deleteWorkout("2026-01-01", "upper");
    expect(getAllWorkoutLogs()).toHaveLength(1);
  });
});

describe("getLastWorkoutLog", () => {
  it("returns the newest earlier session of the same workout", () => {
    saveWorkout({ date: "2026-12-10", workoutId: "upper", exercises: bench("55", "6") });
    saveWorkout({ date: "2026-12-17", workoutId: "upper", exercises: bench("60", "6") });
    saveWorkout({ date: "2026-12-18", workoutId: "push", exercises: bench("99", "1") });
    expect(getLastWorkoutLog("upper")?.date).toBe("2026-12-17");
  });

  it("ignores today's session and empty sessions", () => {
    saveWorkout({ date: "2026-12-17", workoutId: "upper", exercises: bench("60", "6") });
    saveWorkout({ date: "2026-12-19", workoutId: "upper", exercises: bench("", "") });
    saveWorkout({ date: todayDate(), workoutId: "upper", exercises: bench("65", "6") });
    expect(getLastWorkoutLog("upper")?.date).toBe("2026-12-17");
  });

  it("returns null when there is no earlier session", () => {
    expect(getLastWorkoutLog("upper")).toBeNull();
  });
});

describe("backup", () => {
  const upperLog: WorkoutLog = { date: "2026-12-18", workoutId: "upper", exercises: bench("60", "6") };
  const lowerLog: WorkoutLog = { date: "2026-12-19", workoutId: "lower", exercises: { Squat: [{ kg: "80", reps: "6" }] } };

  it("exports an object of storage key -> log, skipping empty sessions", () => {
    saveWorkout(upperLog);
    saveWorkout(lowerLog);
    saveWorkout({ date: "2026-12-17", workoutId: "push", exercises: bench("", "") });
    expect(JSON.parse(exportBackup())).toEqual({
      "gym-tracker:log:2026-12-19:lower": lowerLog,
      "gym-tracker:log:2026-12-18:upper": upperLog,
    });
  });

  it("round-trips through export and import", () => {
    saveWorkout(upperLog);
    saveWorkout(lowerLog);
    const before = getAllWorkoutLogs();
    const file = exportBackup();

    localStorage.clear();
    expect(importBackup(file)).toBe(2);
    expect(getAllWorkoutLogs()).toEqual(before);
  });

  it("replaces the same date + workout but keeps everything else", () => {
    saveWorkout(upperLog);
    const file = exportBackup();
    saveWorkout({ ...upperLog, exercises: bench("70", "3") });
    saveWorkout(lowerLog);

    importBackup(file);
    const logs = getAllWorkoutLogs();
    expect(logs).toHaveLength(2);
    expect(logs.find((log) => log.workoutId === "upper")?.exercises["Bench press"][0].kg).toBe("60");
  });

  it("still imports the older { app, version, logs } format", () => {
    const old = JSON.stringify({ app: "gym-tracker", version: 1, exportedAt: "2026-12-19T10:00:00Z", logs: [upperLog, lowerLog] });
    expect(importBackup(old)).toBe(2);
    expect(getAllWorkoutLogs()).toHaveLength(2);
  });

  const key = "gym-tracker:log:2026-12-18:upper";
  it.each([
    ["not JSON", "nope", /valid JSON/],
    ["a JSON array", JSON.stringify([upperLog]), /Gym Tracker backup/],
    ["another app's JSON", JSON.stringify({ foo: 1 }), /Gym Tracker backup/],
    ["a malformed key", JSON.stringify({ [key]: upperLog, "gym-tracker:log:yesterday:upper": upperLog }), /isn't a valid workout key/],
    ["a damaged log", JSON.stringify({ [key]: { date: "2026-12-18", workoutId: "upper", exercises: "lots" } }), /Entry "gym-tracker:log:2026-12-18:upper" is damaged/],
    ["a key that doesn't match its log", JSON.stringify({ "gym-tracker:log:2026-12-18:lower": upperLog }), /different date or workout/],
    ["an old backup from a newer version", JSON.stringify({ app: "gym-tracker", version: 99, logs: [] }), /newer version/],
    ["an old backup with a damaged entry", JSON.stringify({ app: "gym-tracker", version: 1, logs: [{ date: "bad", workoutId: "upper", exercises: {} }] }), /damaged/],
  ])("rejects %s and saves nothing", (_name, text, message) => {
    saveWorkout(lowerLog);
    expect(() => importBackup(text)).toThrow(message);
    expect(localStorage.length).toBe(1);
  });

  it("rejects the whole file if any entry is bad", () => {
    const text = JSON.stringify({ [key]: upperLog, "gym-tracker:log:2026-12-19:lower": { ...lowerLog, date: "2026-12-20" } });
    expect(() => importBackup(text)).toThrow(/different date or workout/);
    expect(localStorage.length).toBe(0);
  });
});
