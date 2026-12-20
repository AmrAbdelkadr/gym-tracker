"use client";
import { useEffect} from "react";
import { useState } from "react";
import { program } from "./data/program";
 
export default function Home() {
  // Sunday = 0 ... Thursday = 4, matching the Sun to Thu rotation
 const [selectedId, setSelectedId] = useState(program[0].id);

useEffect(() => {
  const day = new Date().getDay();
  if (day <= 4) setSelectedId(program[day].id);
}, []);
  const workout = program.find((w) => w.id === selectedId)!;
 
  return (
    <main className="mx-auto max-w-md p-4 text-white bg-black min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Gym Tracker</h1>
 
      {/* Workout picker */}
      <div className="flex gap-2 overflow-x-auto mb-6">
        {program.map((w) => (
          <button
            key={w.id}
            onClick={() => setSelectedId(w.id)}
            className={`px-4 py-2 rounded-full whitespace-nowrap ${
              w.id === selectedId ? "bg-white text-black" : "bg-neutral-800"
            }`}
          >
            {w.name}
          </button>
        ))}
      </div>
 
      {/* Exercises with 2 sets each */}
      <div className="space-y-4">
        {workout.exercises.map((ex) => (
          <div key={ex.name} className="rounded-xl bg-neutral-900 p-4">
            <div className="flex justify-between mb-3">
              <span className="font-semibold">{ex.name}</span>
              <span className="text-neutral-400">{ex.target}</span>
            </div>
            {[1, 2].map((set) => (
              <div key={set} className="flex items-center gap-2 mb-2">
                <span className="w-12 text-neutral-400">Set {set}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="kg"
                  className="w-20 rounded bg-neutral-800 p-2"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="reps"
                  className="w-20 rounded bg-neutral-800 p-2"
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}
 