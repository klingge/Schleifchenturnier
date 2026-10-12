import { useEffect, useState } from "react";
import { Timer } from "@phosphor-icons/react";
import { getRoundSecondsLeft } from "@/admin-dashboard-state";
import type { Round } from "@/domain/tournament";

export function PublicRoundClock({ round }: { round: Round }) {
  const [left, setLeft] = useState(() => getRoundSecondsLeft(round));
  useEffect(() => {
    setLeft(getRoundSecondsLeft(round));
    if (round.state !== "running") return;
    const timer = window.setInterval(
      () => setLeft(getRoundSecondsLeft(round)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [round]);
  if (!["running", "paused"].includes(round.state)) return null;
  return (
    <span className="public-round-clock">
      <Timer aria-hidden="true" />
      <b role="timer" aria-label={`${left} Sekunden verbleibend`}>
        {String(Math.floor(left / 60)).padStart(2, "0")}:
        {String(left % 60).padStart(2, "0")}
      </b>
    </span>
  );
}
