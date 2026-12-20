// All localStorage access lives here, so components never touch it directly.
import { useMemo, useSyncExternalStore } from "react";

export type SetEntry = { kg: string; reps: string };

// One saved workout: which day, which workout, and the sets per exercise name.
export type WorkoutLog = {
  date: string; // "YYYY-MM-DD" in local time
  workoutId: string;
  exercises: Record<string, SetEntry[]>;
};

const PREFIX = "gym-tracker:log";

// Local date, not toISOString(), which is UTC and can give yesterday's date late at night.
export function todayDate(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function keyFor(date: string, workoutId: string): string {
  return `${PREFIX}:${date}:${workoutId}`;
}

// --- Change notifications, so React re-reads after we save ---

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // "storage" fires when another tab changes localStorage
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (e.g. some private modes)
  }
}

function parseLog(raw: string): WorkoutLog | null {
  try {
    return JSON.parse(raw) as WorkoutLog;
  } catch {
    return null;
  }
}

// True if at least one kg or reps box was filled in
function hasAnySet(log: WorkoutLog): boolean {
  return Object.values(log.exercises).some((sets) =>
    sets.some((set) => set && (set.kg !== "" || set.reps !== "")),
  );
}

// Raw JSON of the most recent non-empty log for this workout before today.
// Returns a string (not an object) so useSyncExternalStore can compare snapshots.
function readLastRaw(workoutId: string): string | null {
  const today = todayDate();
  let bestDate = "";
  let bestRaw: string | null = null;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(`${PREFIX}:`)) continue;
      const [date, id] = key.slice(PREFIX.length + 1).split(":");
      // "YYYY-MM-DD" strings sort the same as dates
      if (id !== workoutId || date >= today || date <= bestDate) continue;
      const raw = localStorage.getItem(key);
      const log = raw ? parseLog(raw) : null;
      if (log && hasAnySet(log)) {
        bestDate = date;
        bestRaw = raw;
      }
    }
  } catch {
    return null; // storage blocked
  }
  return bestRaw;
}

// --- Public API ---

export function saveWorkout(log: WorkoutLog): void {
  try {
    localStorage.setItem(keyFor(log.date, log.workoutId), JSON.stringify(log));
  } catch {
    // Storage full or blocked: nothing we can do here.
  }
  listeners.forEach((listener) => listener());
}

// Removes one session (one date + workout). Does nothing if it isn't saved.
export function deleteWorkout(date: string, workoutId: string): void {
  try {
    localStorage.removeItem(keyFor(date, workoutId));
  } catch {
    // Storage blocked: nothing we can do here.
  }
  listeners.forEach((listener) => listener());
}

// Today's log for a workout. Returns null on the server and during hydration,
// then the saved log (or an empty one) once running in the browser.
export function useWorkoutLog(workoutId: string): WorkoutLog | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(keyFor(todayDate(), workoutId)), // client
    () => undefined, // server: not loaded yet
  );

  return useMemo(() => {
    if (raw === undefined) return null;
    const empty: WorkoutLog = { date: todayDate(), workoutId, exercises: {} };
    if (raw === null) return empty;
    return parseLog(raw) ?? empty; // corrupt JSON: start fresh
  }, [raw, workoutId]);
}

// Every saved log with at least one set filled in, newest date first.
// Plain function (not a hook): use useAllWorkoutLogs() in components.
export function getAllWorkoutLogs(): WorkoutLog[] {
  const logs: WorkoutLog[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(`${PREFIX}:`)) continue;
      const raw = localStorage.getItem(key);
      const log = raw ? parseLog(raw) : null;
      if (log && hasAnySet(log)) logs.push(log);
    }
  } catch {
    return []; // storage blocked
  }
  // Tie-break on workoutId so the order (and the snapshot string) is always the same
  return logs.sort(
    (a, b) => b.date.localeCompare(a.date) || a.workoutId.localeCompare(b.workoutId),
  );
}

// All saved sessions for the history page (null on the server and during hydration).
// The snapshot is a JSON string so useSyncExternalStore can compare it cheaply.
export function useAllWorkoutLogs(): WorkoutLog[] | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(getAllWorkoutLogs()), // client
    () => null, // server
  );
  return useMemo(() => (raw ? (JSON.parse(raw) as WorkoutLog[]) : null), [raw]);
}

// The last session of this workout before today, or null if there isn't one
// (always null on the server and during hydration).
export function useLastWorkoutLog(workoutId: string): WorkoutLog | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => readLastRaw(workoutId), // client
    () => null, // server
  );
  return useMemo(() => (raw ? parseLog(raw) : null), [raw]);
}

// --- Backup: export to / import from a JSON file ---
//
// File format: an object mapping each storage key to its log, e.g.
//   { "gym-tracker:log:2026-12-18:upper": { "date": "2026-12-18", "workoutId": "upper", ... } }
// Older backups used { app: "gym-tracker", version: 1, exportedAt, logs: WorkoutLog[] };
// import still reads those so earlier backup files keep working.

export type Backup = Record<string, WorkoutLog>;

// "gym-tracker:log:2026-12-18:upper" -> date "2026-12-18", workoutId "upper"
const KEY_PATTERN = new RegExp(`^${PREFIX}:(\\d{4}-\\d{2}-\\d{2}):([^:]+)$`);

// Everything saved (newest first), as pretty-printed JSON ready to download
export function exportBackup(): string {
  const backup: Backup = {};
  for (const log of getAllWorkoutLogs()) backup[keyFor(log.date, log.workoutId)] = log;
  return JSON.stringify(backup, null, 2);
}

// Checks one log from a file and returns a clean copy, or null if it's malformed.
// Files come from outside the app, so nothing is trusted.
function toValidLog(value: unknown): WorkoutLog | null {
  if (typeof value !== "object" || value === null) return null;
  const { date, workoutId, exercises } = value as Record<string, unknown>;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  // ":" would break the localStorage key format
  if (typeof workoutId !== "string" || workoutId === "" || workoutId.includes(":")) return null;
  if (typeof exercises !== "object" || exercises === null || Array.isArray(exercises)) return null;

  const clean: Record<string, SetEntry[]> = {};
  for (const [name, sets] of Object.entries(exercises)) {
    if (!Array.isArray(sets)) return null;
    clean[name] = sets.map((set) => ({
      kg: typeof set?.kg === "string" ? set.kg : "",
      reps: typeof set?.reps === "string" ? set.reps : "",
    }));
  }
  return { date, workoutId, exercises: clean };
}

// Long or odd keys from a file are shortened before going into an error message
function showKey(key: string): string {
  return JSON.stringify(key.length > 60 ? `${key.slice(0, 57)}...` : key);
}

// Current format: every key must be a gym-tracker key, every value a valid log,
// and the key must match the log's own date + workout.
function logsFromKeyedBackup(data: Record<string, unknown>): WorkoutLog[] {
  const entries = Object.entries(data);
  if (entries.length > 0 && !entries.some(([key]) => key.startsWith(`${PREFIX}:`))) {
    throw new Error("This file isn't a Gym Tracker backup.");
  }
  return entries.map(([key, value]) => {
    const match = KEY_PATTERN.exec(key);
    if (!match) throw new Error(`${showKey(key)} isn't a valid workout key, so nothing was imported.`);
    const log = toValidLog(value);
    if (!log) throw new Error(`Entry ${showKey(key)} is damaged, so nothing was imported.`);
    if (log.date !== match[1] || log.workoutId !== match[2]) {
      throw new Error(`Entry ${showKey(key)} holds a different date or workout than its key, so nothing was imported.`);
    }
    return log;
  });
}

// Older format: { app: "gym-tracker", version: 1, exportedAt, logs: [...] }
function logsFromLegacyBackup(data: { version?: unknown; logs: unknown[] }): WorkoutLog[] {
  if (typeof data.version !== "number" || data.version > 1) {
    throw new Error("This backup was made by a newer version of the app.");
  }
  const logs = data.logs.map(toValidLog);
  if (logs.some((log) => log === null)) {
    throw new Error("This backup has damaged workout entries, so nothing was imported.");
  }
  return logs as WorkoutLog[];
}

// Saves every log in a backup file. Logs with the same date + workout are replaced;
// everything else already saved is kept. Returns how many logs were imported.
// Throws an Error with a user-readable message if the file is not a valid backup,
// in which case nothing is saved.
export function importBackup(text: string): number {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("This file isn't a Gym Tracker backup.");
  }

  // Validate everything first, so a bad file saves nothing
  const record = data as Record<string, unknown>;
  const logs =
    record.app === "gym-tracker" && Array.isArray(record.logs)
      ? logsFromLegacyBackup(record as { version?: unknown; logs: unknown[] })
      : logsFromKeyedBackup(record);

  try {
    for (const log of logs) {
      localStorage.setItem(keyFor(log.date, log.workoutId), JSON.stringify(log));
    }
  } catch {
    throw new Error("Couldn't save to this browser's storage (it may be full or blocked).");
  } finally {
    listeners.forEach((listener) => listener()); // refresh the UI once
  }
  return logs.length;
}

// Plain-function version of useLastWorkoutLog, for code outside React (and tests)
export function getLastWorkoutLog(workoutId: string): WorkoutLog | null {
  const raw = readLastRaw(workoutId);
  return raw ? parseLog(raw) : null;
}
