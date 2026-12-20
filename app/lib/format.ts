import type { SetEntry } from "./storage";

// "60kg × 6 · 60kg × 5", or null if no set was filled in.
// Reps-only sets (planks, carries) show just the number: "45 · 40".
export function formatSets(sets: SetEntry[] | undefined): string | null {
  const filled = (sets ?? []).filter((s) => s && (s.kg !== "" || s.reps !== ""));
  if (filled.length === 0) return null;
  return filled.map((s) => (s.kg === "" ? s.reps : `${s.kg}kg × ${s.reps || "–"}`)).join(" · ");
}

// "2026-12-18" -> "Thu, Dec 18" (parsed as local time, not UTC)
export function formatDate(date: string): string {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// 90 -> "1:30", 5 -> "0:05"
export function formatTimer(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
