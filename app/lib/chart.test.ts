import { describe, expect, it } from "vitest";
import { niceTicks } from "./chart";

describe("niceTicks", () => {
  it("covers the range with round numbers", () => {
    const ticks = niceTicks(57.5, 65);
    expect(ticks[0]).toBeLessThanOrEqual(57.5);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(65);
    expect(ticks).toEqual([57.5, 60, 62.5, 65]); // 2.5 steps, like gym plates
  });

  it("gives a range around a flat series", () => {
    const ticks = niceTicks(60, 60);
    expect(ticks[0]).toBeLessThan(60);
    expect(ticks.at(-1)).toBeGreaterThan(60);
  });

  it("handles small decimal ranges without float noise", () => {
    expect(niceTicks(0.1, 0.3, 2)).toEqual([0.1, 0.2, 0.3]);
  });

  it("always returns at least two ticks", () => {
    expect(niceTicks(0, 1).length).toBeGreaterThanOrEqual(2);
  });
});
