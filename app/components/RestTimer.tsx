"use client";
import { useEffect, useRef, useState } from "react";
import { formatTimer } from "../lib/format";

const PRESETS = [60, 90, 120]; // seconds

// Current time in ms. Only called from event handlers and the interval, never during render.
const clock = () => Date.now();

// Short beep with the Web Audio API (iPhones can't vibrate from a web page)
function beep(audio: AudioContext) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.2, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.4);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + 0.4);
}

// Bar fixed to the bottom of the screen with a rest countdown.
// Stores the end time, not "seconds left", so it stays correct even when
// the phone throttles timers in the background.
export default function RestTimer() {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState(false);
  // Created on the first tap: browsers only allow audio after a user gesture
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const t = clock();
      if (t < endsAt) {
        setNow(t);
        return;
      }
      setEndsAt(null);
      setFinished(true);
      navigator.vibrate?.([300, 100, 300]);
      if (audio.current) beep(audio.current);
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  function start(seconds: number) {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    const t = clock();
    setNow(t);
    setEndsAt(t + seconds * 1000);
    setFinished(false);
  }

  const running = endsAt !== null;

  return (
    <div className="fixed inset-x-0 bottom-0 border-t border-neutral-800 bg-neutral-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-2 p-3">
        {running ? (
          <>
            <span className="flex-1 text-2xl font-bold tabular-nums" aria-live="polite">
              {formatTimer((endsAt - now) / 1000)}
            </span>
            <button
              onClick={() => setEndsAt((end) => (end === null ? end : end + 15_000))}
              className="px-4 py-2 rounded-full bg-neutral-800"
            >
              +15s
            </button>
            <button onClick={() => setEndsAt(null)} className="px-4 py-2 rounded-full bg-neutral-800">
              Stop
            </button>
          </>
        ) : (
          <>
            <span className={`flex-1 ${finished ? "font-semibold text-green-400" : "text-neutral-400"}`}>
              {finished ? "Rest over, next set!" : "Rest"}
            </span>
            {PRESETS.map((seconds) => (
              <button
                key={seconds}
                onClick={() => start(seconds)}
                className="px-4 py-2 rounded-full bg-neutral-800"
              >
                {seconds < 120 ? `${seconds}s` : `${seconds / 60}m`}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
