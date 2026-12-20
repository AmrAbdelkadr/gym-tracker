"use client";
import { useMemo, useState, useSyncExternalStore } from "react";
import { program } from "./data/program";
import Link from "next/link";
import {
  saveWorkout,
  useAllWorkoutLogs,
  useLastWorkoutLog,
  useWorkoutLog,
  type SetEntry,
} from "./lib/storage";
import { formatDate, formatSets } from "./lib/format";
import { compareSet, isPersonalRecord, previousBests, type Trend } from "./lib/progress";
import RestTimer from "./components/RestTimer";

const EMPTY_SET: SetEntry = { kg: "", reps: "" };

const TREND_STYLE: Record<Trend, { symbol: string; className: string; label: string }> = {
  up: { symbol: "↑", className: "text-green-400", label: "Better than last time" },
  same: { symbol: "=", className: "text-neutral-400", label: "Same as last time" },
  down: { symbol: "↓", className: "text-red-400", label: "Less than last time" },
};

// Sunday = 0 ... Thursday = 4, matching the Sun to Thu rotation; Upper on other days
function todayWorkoutId(): string {
  const day = new Date().getDay();
  return day <= 4 ? program[day].id : program[0].id;
}

// The day never changes "under" React here, so there is nothing to subscribe to
const noSubscribe = () => () => {};

export default function Home() {
  // The workout the user tapped, or null to use today's default
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Today's workout in the browser; program[0] on the server, so hydration matches
  const todayId = useSyncExternalStore(noSubscribe, todayWorkoutId, () => program[0].id);
  const selectedId = pickedId ?? todayId;
  // Today's saved sets for this workout; null until loaded in the browser
  const log = useWorkoutLog(selectedId);
  // Last session of the same workout, to beat today
  const lastLog = useLastWorkoutLog(selectedId);
  // Heaviest kg per exercise before today, for the PR badge
  const allLogs = useAllWorkoutLogs();
  const bests = useMemo(
    () => (allLogs && log ? previousBests(allLogs, log.date) : new Map<string, number>()),
    [allLogs, log],
  );

  const workout = program.find((w) => w.id === selectedId)!;

  function getSet(exercise: string, index: number): SetEntry {
    return log?.exercises[exercise]?.[index] ?? EMPTY_SET;
  }

  function updateSet(exercise: string, index: number, field: keyof SetEntry, value: string) {
    if (!log) return;
    const sets = [...(log.exercises[exercise] ?? [EMPTY_SET, EMPTY_SET])];
    sets[index] = { ...getSet(exercise, index), [field]: value };
    saveWorkout({ ...log, exercises: { ...log.exercises, [exercise]: sets } });
  }

  return (
    <main className="mx-auto w-full max-w-md p-4 pb-24 text-white bg-black min-h-screen">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Gym Tracker</h1>
        <nav className="flex gap-4">
          <Link href="/progress" className="text-neutral-400 hover:text-white">
            Progress
          </Link>
          <Link href="/history" className="text-neutral-400 hover:text-white">
            History
          </Link>
        </nav>
      </div>

      {/* Workout picker */}
      <div className="flex gap-2 overflow-x-auto mb-6">
        {program.map((w) => (
          <button
            key={w.id}
            onClick={() => setPickedId(w.id)}
            className={`px-4 py-2 rounded-full whitespace-nowrap ${
              w.id === selectedId ? "bg-white text-black" : "bg-neutral-800"
            }`}
          >
            {w.name}
          </button>
        ))}
      </div>

      {lastLog && (
        <p className="text-sm text-neutral-400 mb-4">
          Last {workout.name}: {formatDate(lastLog.date)}
        </p>
      )}

      {/* Exercises with 2 sets each */}
      <div className="space-y-4">
        {workout.exercises.map((ex) => {
          const last = formatSets(lastLog?.exercises[ex.name]);
          const isPR = isPersonalRecord(log?.exercises[ex.name], bests.get(ex.name));
          return (
            <div key={ex.name} className="rounded-xl bg-neutral-900 p-4">
              <div className={`flex justify-between ${last ? "mb-1" : "mb-3"}`}>
                <span className="font-semibold">
                  {ex.name}
                  {isPR && (
                    <span className="ml-2 rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-black">
                      PR
                    </span>
                  )}
                </span>
                <span className="text-neutral-400">{ex.target}</span>
              </div>
              {last && (
                <p className="text-sm text-neutral-500 mb-3">Last: {last}</p>
              )}
              {[1, 2].map((set) => {
                const trend = compareSet(getSet(ex.name, set - 1), lastLog?.exercises[ex.name]?.[set - 1]);
                return (
                  <div key={set} className="flex items-center gap-2 mb-2">
                    <span className="w-12 text-neutral-400">Set {set}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="kg"
                      value={getSet(ex.name, set - 1).kg}
                      onChange={(e) => updateSet(ex.name, set - 1, "kg", e.target.value)}
                      className="w-20 rounded bg-neutral-800 p-2"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="reps"
                      value={getSet(ex.name, set - 1).reps}
                      onChange={(e) => updateSet(ex.name, set - 1, "reps", e.target.value)}
                      className="w-20 rounded bg-neutral-800 p-2"
                    />
                    {trend && (
                      <span
                        className={`w-6 text-center text-lg font-bold ${TREND_STYLE[trend].className}`}
                        title={TREND_STYLE[trend].label}
                        aria-label={TREND_STYLE[trend].label}
                      >
                        {TREND_STYLE[trend].symbol}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {/* pb-24 on <main> keeps the last exercise above this bar */}
      <RestTimer />
    </main>
  );
}
