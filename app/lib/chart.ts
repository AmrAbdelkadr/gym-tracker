// Small helpers for drawing charts. No React here, so they're easy to test.

// A "nice" step near `rough`: 1, 2, 2.5 or 5 times a power of ten
function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * power;
}

// Round axis ticks covering [min, max], about `count` intervals, e.g. 57.5..65 -> 56, 58, ... 66.
// A flat series (min === max) still gets a range around it.
export function niceTicks(min: number, max: number, count = 3): number[] {
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.1);
    min -= pad;
    max += pad;
  }
  const step = niceStep((max - min) / count);
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  // Small epsilon so floating point (e.g. 0.1 + 0.2) doesn't drop the last tick
  for (let t = start; t <= max + step * 1e-9 || ticks.length < 2; t += step) {
    ticks.push(Number(t.toFixed(10)));
    if (t >= max) break;
  }
  return ticks;
}
