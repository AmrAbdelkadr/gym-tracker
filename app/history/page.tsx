"use client";
import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { program } from "../data/program";
import {
  deleteWorkout,
  exportBackup,
  importBackup,
  todayDate,
  useAllWorkoutLogs,
  type WorkoutLog,
} from "../lib/storage";
import { formatDate, formatSets } from "../lib/format";

// Exercise names in program order, then any saved ones no longer in the program
function exerciseOrder(log: WorkoutLog): string[] {
  const inProgram = program.find((w) => w.id === log.workoutId)?.exercises.map((e) => e.name) ?? [];
  const extra = Object.keys(log.exercises).filter((name) => !inProgram.includes(name));
  return [...inProgram, ...extra];
}

export default function HistoryPage() {
  // null until loaded in the browser
  const logs = useAllWorkoutLogs();
  // Hidden <input type="file">, opened by the Import button
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  function handleExport() {
    // Build a file in memory and click a temporary link to download it
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gym-tracker-backup-${todayDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Backup downloaded.");
  }

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires onChange
    if (!file) return;
    if (!window.confirm("Import this backup? Workouts with the same date and workout will be replaced.")) {
      return;
    }
    try {
      const count = importBackup(await file.text());
      setMessage(`Imported ${count} workout${count === 1 ? "" : "s"}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Import failed.");
    }
  }

  function handleDelete(log: WorkoutLog, name: string) {
    const label = `${name} on ${formatDate(log.date)}`;
    if (!window.confirm(`Delete ${label}? This can't be undone.`)) return;
    deleteWorkout(log.date, log.workoutId);
    setMessage(`Deleted ${label}.`);
  }

  return (
    <main className="mx-auto w-full max-w-md p-4 text-white bg-black min-h-screen">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">History</h1>
        <Link href="/" className="text-neutral-400 hover:text-white">
          ← Back
        </Link>
      </div>

      {/* Backup */}
      <div className="flex gap-2 mb-2">
        <button
          onClick={handleExport}
          disabled={!logs || logs.length === 0}
          className="px-4 py-2 rounded-full bg-neutral-800 disabled:opacity-40"
        >
          Export
        </button>
        <button
          onClick={() => fileInput.current?.click()}
          className="px-4 py-2 rounded-full bg-neutral-800"
        >
          Import
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          onChange={handleImport}
          className="hidden"
        />
      </div>
      <p className="text-sm text-neutral-400 mb-6 min-h-5">{message}</p>

      {logs && logs.length === 0 && (
        <p className="text-neutral-400">No workouts saved yet. Log some sets and they&apos;ll show up here.</p>
      )}

      <div className="space-y-4">
        {logs?.map((log) => {
          const name = program.find((w) => w.id === log.workoutId)?.name ?? log.workoutId;
          return (
            <div key={`${log.date}:${log.workoutId}`} className="rounded-xl bg-neutral-900 p-4">
              <div className="flex justify-between mb-3">
                <span className="font-semibold">{name}</span>
                <span className="text-neutral-400">{formatDate(log.date)}</span>
              </div>
              <ul className="space-y-1 text-sm">
                {exerciseOrder(log).map((exercise) => {
                  const sets = formatSets(log.exercises[exercise]);
                  if (!sets) return null;
                  return (
                    <li key={exercise} className="flex justify-between gap-4">
                      <span className="text-neutral-300">{exercise}</span>
                      <span className="text-neutral-400 text-right">{sets}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="flex justify-end mt-3">
                <button
                  onClick={() => handleDelete(log, name)}
                  className="text-sm text-neutral-500 hover:text-red-400"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
