import { describe, expect, it } from "vitest";
import { formatDate, formatSets, formatTimer } from "./format";

describe("formatSets", () => {
  it("joins filled sets", () => {
    expect(
      formatSets([
        { kg: "60", reps: "6" },
        { kg: "60", reps: "5" },
      ]),
    ).toBe("60kg × 6 · 60kg × 5");
  });

  it("shows just the reps when there's no weight (planks, carries)", () => {
    expect(formatSets([{ kg: "", reps: "45" }, { kg: "", reps: "40" }])).toBe("45 · 40");
  });

  it("shows a dash for missing reps", () => {
    expect(formatSets([{ kg: "40", reps: "" }])).toBe("40kg × –");
  });

  it("skips empty sets", () => {
    expect(formatSets([{ kg: "", reps: "" }, { kg: "50", reps: "8" }])).toBe("50kg × 8");
  });

  it("returns null when nothing was filled in", () => {
    expect(formatSets(undefined)).toBeNull();
    expect(formatSets([])).toBeNull();
    expect(formatSets([{ kg: "", reps: "" }])).toBeNull();
  });
});

describe("formatDate", () => {
  it("keeps the same calendar day (parsed as local time, not UTC)", () => {
    // Compare with a Date built in local time, so the test works in any language
    const expected = new Date(2026, 11, 18).toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    expect(formatDate("2026-12-18")).toBe(expected);
  });
});

describe("formatTimer", () => {
  it("formats minutes and padded seconds", () => {
    expect(formatTimer(90)).toBe("1:30");
    expect(formatTimer(120)).toBe("2:00");
    expect(formatTimer(5)).toBe("0:05");
  });

  it("rounds partial seconds up and never goes negative", () => {
    expect(formatTimer(4.2)).toBe("0:05");
    expect(formatTimer(-3)).toBe("0:00");
  });
});
