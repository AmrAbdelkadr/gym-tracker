"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { program } from "../data/program";
import { useAllWorkoutLogs } from "../lib/storage";
import { exerciseProgress, exercisesWithData } from "../lib/progress";
import { formatDate } from "../lib/format";
import LineChart from "../components/LineChart";

// Every exercise in the program, in program order (used to sort the picker)
const PROGRAM_ORDER = program.flatMap((workout) => workout.exercises.map((e) => e.name));

export default function ProgressPage() {
  // null until loaded in the browser
  const logs = useAllWorkoutLogs();
  const exercises = useMemo(() => (logs ? exercisesWithData(logs, PROGRAM_ORDER) : []), [logs]);

  // The exercise the user picked, or the first one with data
  const [picked, setPicked] = useState<string | null>(null);
  const exercise = picked && exercises.includes(picked) ? picked : exercises[0];

  const progress = useMemo(
    () => (logs && exercise ? exerciseProgress(logs, exercise) : null),
    [logs, exercise],
  );
  const points = progress?.points ?? [];
  const unit = progress?.unit ?? "kg";
  const best = points.length > 0 ? Math.max(...points.map((p) => p.value)) : null;
  const change = points.length > 1 ? points[points.length - 1].value - points[0].value : null;

  return (
    <main className="mx-auto w-full max-w-md p-4 text-white bg-black min-h-screen">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Progress</h1>
        <Link href="/" className="text-neutral-400 hover:text-white">
          ← Back
        </Link>
      </div>

      {logs && exercises.length === 0 && (
        <p className="text-neutral-400">No sets logged yet. Your progress will show up here.</p>
      )}

      {exercise && (
        <>
          <label className="block mb-4">
            <span className="sr-only">Exercise</span>
            <select
              value={exercise}
              onChange={(e) => setPicked(e.target.value)}
              className="w-full rounded-lg bg-neutral-800 p-3"
            >
              {exercises.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          {/* Headline numbers */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <Stat label={unit === "kg" ? "Best" : "Most reps"} value={best === null ? "–" : `${best} ${unit}`} />
            <Stat
              label="Since first"
              value={change === null ? "–" : `${change > 0 ? "+" : ""}${Number(change.toFixed(2))} ${unit}`}
            />
            <Stat label="Sessions" value={String(points.length)} />
          </div>

          <div className="rounded-xl bg-neutral-900 p-4 mb-4">
            <p className="text-sm text-neutral-400 mb-2">
              {unit === "kg" ? "Heaviest set each session (kg)" : "Most reps each session"}
            </p>
            {points.length > 0 && (
              <LineChart
                key={exercise}
                points={points}
                unit={unit}
                label={`${exercise}: ${unit === "kg" ? "heaviest set" : "most reps"} per session`}
              />
            )}
          </div>

          {/* Table view: the same data without needing to hover */}
          <details className="rounded-xl bg-neutral-900 p-4">
            <summary className="cursor-pointer text-neutral-300">Show as table</summary>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-neutral-400">
                  <th className="font-normal pb-1">Date</th>
                  <th className="font-normal pb-1 text-right">{unit === "kg" ? "Heaviest (kg)" : "Reps"}</th>
                </tr>
              </thead>
              <tbody>
                {[...points].reverse().map((p) => (
                  <tr key={p.date} className="border-t border-neutral-800">
                    <td className="py-1">{formatDate(p.date)}</td>
                    <td className="py-1 text-right tabular-nums">{p.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-neutral-900 p-3">
      <div className="text-xs text-neutral-400">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
