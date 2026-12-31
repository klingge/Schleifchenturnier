import { useEffect } from "react";
import type { Round } from "@/domain/tournament";
import { openMatches, secondsLeft } from "./round-status";

/** A phone that slept through the end only whistles if it is not long ago. */
const LATEST_SECONDS = 60;
/** Two short blasts and a long one: start and length in seconds. */
const BLASTS = [
  [0, 0.25],
  [0.4, 0.25],
  [0.8, 1.1],
] as const;
const LENGTH_MS = 2_000;

let context: AudioContext | null = null;

/** Browsers only allow sound after a tap, so every tap readies it. */
function ready() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume().catch(() => {});
}

/** iPhones mute web pages with the ringer switch unless they play media. */
function setSession(type: "auto" | "playback") {
  const { audioSession } = navigator as { audioSession?: { type: string } };
  if (audioSession) audioSession.type = type;
}

function blast(audio: AudioContext, start: number, length: number) {
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(0.5, start + 0.02);
  volume.gain.setValueAtTime(0.5, start + length - 0.05);
  volume.gain.linearRampToValueAtTime(0, start + length);
  volume.connect(audio.destination);
  // The pea in the whistle makes both tones flutter.
  const pea = audio.createOscillator();
  const flutter = audio.createGain();
  pea.frequency.value = 38;
  flutter.gain.value = 110;
  pea.connect(flutter);
  const tones = [2_350, 2_820].map((frequency) => {
    const tone = audio.createOscillator();
    tone.type = "triangle";
    tone.frequency.value = frequency;
    flutter.connect(tone.frequency);
    tone.connect(volume);
    return tone;
  });
  for (const source of [pea, ...tones]) {
    source.start(start);
    source.stop(start + length);
  }
}

export async function whistle() {
  const audio = context;
  if (!audio) return;
  setSession("playback");
  const asked = Date.now();
  try {
    if (audio.state !== "running") await audio.resume();
    // Without a tap the browser may hold this back; too late is wrong then.
    if (Date.now() - asked > LENGTH_MS) return;
    for (const [start, length] of BLASTS)
      blast(audio, audio.currentTime + 0.05 + start, length);
  } catch {
    // The page still says that the time is up.
  } finally {
    window.setTimeout(() => setSession("auto"), LENGTH_MS + 500);
  }
}

/** Whistles once when the time runs out, on every page of the tournament. */
export function useWhistle(round: Round | null) {
  useEffect(() => {
    window.addEventListener("click", ready, true);
    window.addEventListener("keydown", ready, true);
    return () => {
      window.removeEventListener("click", ready, true);
      window.removeEventListener("keydown", ready, true);
    };
  }, []);

  const end =
    round?.state === "running" && openMatches(round) > 0
      ? round.expires_at
      : null;

  useEffect(() => {
    if (!end || !round) return;
    const left = secondsLeft(round);
    if (left <= 0) return;
    const timer = window.setTimeout(() => {
      if (secondsLeft(round) > -LATEST_SECONDS) void whistle();
    }, left * 1000);
    return () => window.clearTimeout(timer);
    // Only another end of the round sets the timer again.
  }, [round?.id, end]);

  // A sleeping phone cannot whistle, so the screen stays on during the round.
  useEffect(() => {
    if (!end || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const keepAwake = async () => {
      if (document.visibilityState !== "visible" || lock?.released === false)
        return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (over) void next.release();
        else lock = next;
      } catch {
        // Refused, for example when the battery is low.
      }
    };
    const seen = () => void keepAwake();
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", seen);
      void lock?.release();
    };
  }, [end]);
}
