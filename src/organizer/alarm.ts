import { useEffect } from "react";
import type { Round } from "@/domain/tournament";
import { openMatches, secondsLeft } from "./round-status";

/** A phone that slept through the end only rings if it is not long ago. */
const LATEST_SECONDS = 60;
/** Like an alarm clock: four quick beeps every second, until somebody taps. */
const BEEPS = 4;
const BEEP_SECONDS = 0.07;
const BEEP_EVERY = 0.125;
const RINGING_SECONDS = 8;
/** A sound the browser held back longer than this comes too late. */
const PATIENCE_MS = 2_000;

let context: AudioContext | null = null;
let ringing: GainNode | null = null;
let quiet: number | undefined;

/** Browsers only allow sound after a tap; the same tap turns the alarm off. */
function tapped() {
  stop();
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume().catch(() => {});
}

/** iPhones mute web pages with the ringer switch unless they play media. */
function setSession(type: "auto" | "playback") {
  const { audioSession } = navigator as { audioSession?: { type: string } };
  if (audioSession) audioSession.type = type;
}

function stop() {
  window.clearTimeout(quiet);
  if (!ringing) return;
  ringing.disconnect();
  ringing = null;
  setSession("auto");
}

function beep(audio: AudioContext, output: GainNode, start: number) {
  const volume = audio.createGain();
  const end = start + BEEP_SECONDS;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(0.8, start + 0.004);
  volume.gain.setValueAtTime(0.8, end - 0.008);
  volume.gain.linearRampToValueAtTime(0, end);
  volume.connect(output);
  const tone = audio.createOscillator();
  tone.type = "square";
  tone.frequency.value = 2_050;
  tone.connect(volume);
  tone.start(start);
  tone.stop(end);
}

export async function ring(seconds = RINGING_SECONDS) {
  const audio = context;
  if (!audio) return;
  stop();
  setSession("playback");
  const output = audio.createGain();
  output.connect(audio.destination);
  ringing = output;
  quiet = window.setTimeout(stop, seconds * 1000 + PATIENCE_MS);
  const asked = Date.now();
  try {
    if (audio.state !== "running") await audio.resume();
    if (ringing !== output || Date.now() - asked > PATIENCE_MS) return;
    const start = audio.currentTime + 0.05;
    for (let second = 0; second < seconds; second += 1)
      for (let index = 0; index < BEEPS; index += 1)
        beep(audio, output, start + second + index * BEEP_EVERY);
  } catch {
    // The page still says that the time is up.
  }
}

/** Rings once when the time runs out, on every page of the tournament. */
export function useAlarm(round: Round | null) {
  useEffect(() => {
    window.addEventListener("click", tapped, true);
    window.addEventListener("keydown", tapped, true);
    return () => {
      window.removeEventListener("click", tapped, true);
      window.removeEventListener("keydown", tapped, true);
      stop();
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
      if (secondsLeft(round) > -LATEST_SECONDS) void ring();
    }, left * 1000);
    return () => window.clearTimeout(timer);
    // Only another end of the round sets the timer again.
  }, [round?.id, end]);

  // A sleeping phone cannot ring, so the screen stays on during the round.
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
