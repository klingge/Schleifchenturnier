import { useNavigate } from "react-router-dom";
import type { Player } from "@/domain/tournament";
import { useApp } from "./app-context";
import { timeChange } from "./plan-text";
import { QuietButton } from "./parts";
import { betterRoundCount, fairnessNote, roundStatus } from "./round-status";
import { SlipPicker } from "./SlipPicker";

/** Everybody in the tournament; tapping a slip means having a longer break. */
export function PeoplePage() {
  const { tournament, base } = useApp();
  const navigate = useNavigate();
  const { data, change } = tournament;
  const { event, players, currentRound: round } = data;
  const { policy } = roundStatus(data, 0);
  const active = players.filter((player) => player.active).length;
  const away = players.length - active;

  const patchPlayer = (id: string, values: Partial<Player>) =>
    change({
      path: `/admin/players/${id}`,
      method: "PATCH",
      body: {
        ...(values.display_name !== undefined && { name: values.display_name }),
        ...(values.active !== undefined && { active: values.active === 1 }),
      },
      patch: (current) => ({
        ...current,
        players: current.players.map((player) =>
          player.id === id ? { ...player, ...values } : player,
        ),
      }),
    });

  const first =
    active < 4
      ? "Ab vier Teilnehmern kann es losgehen."
      : away
        ? `${away} Teilnehmer ${away === 1 ? "setzt" : "setzen"} aus.`
        : "Wer aussetzt: Zettel antippen.";
  // Changes never touch slips that already lie on a court.
  const second = round
    ? policy.finalRound
      ? ""
      : `Gilt ab Runde ${round.round_number + 1}. ${event.planned_round_count === null ? "" : fairnessNote(data)}`
    : active < 4
      ? ""
      : fairnessNote(data);

  const planned = event.planned_round_count;
  const better = betterRoundCount(data);
  const adjust = (plannedRoundCount: number) =>
    change({
      path: `/admin/events/${event.id}`,
      method: "PATCH",
      body: { plannedRoundCount },
      patch: (current) => ({
        ...current,
        event: { ...current.event, planned_round_count: plannedRoundCount },
      }),
    });

  return (
    <SlipPicker
      offer={
        planned !== null &&
        better !== null && (
          <div className="angebot">
            <p>
              Mit <b>{better} Runden</b> ist es wieder fair.
              <small>
                {timeChange(
                  planned,
                  better,
                  event.default_round_duration_seconds / 60,
                )}
              </small>
            </p>
            <QuietButton onClick={() => void adjust(better)}>
              Anpassen
            </QuietButton>
          </div>
        )
      }
      title="Teilnehmer"
      slips={players.map((player) => ({
        id: player.id,
        name: player.display_name,
        active: player.active === 1,
      }))}
      hint={active === 1 ? "1 spielt mit" : `${active} spielen mit`}
      notes={
        policy.configurationLocked ? (
          "Das Turnier ist beendet."
        ) : (
          <>
            {first}
            {first && second && <br />}
            {second}
          </>
        )
      }
      placeholder="Wer kommt dazu?"
      inputLabel="Name"
      states={{ on: "spielt mit", off: "setzt aus" }}
      locked={policy.configurationLocked}
      onDone={() => void navigate(base)}
      onAdd={(name) =>
        change({
          path: `/admin/events/${event.id}/players`,
          method: "POST",
          body: { name },
          patch: (current) => ({
            ...current,
            // An answer in between may already contain the new slip.
            players: [
              ...current.players.filter((item) => item.display_name !== name),
              {
                id: `neu:${name}`,
                display_name: name,
                emoji: "",
                active: 1,
                wins: 0,
                sitOuts: 0,
                playedMatches: 0,
                rank: 0,
              },
            ],
          }),
        })
      }
      onToggle={(slip) => {
        if (!slip.id.startsWith("neu:"))
          void patchPlayer(slip.id, { active: slip.active ? 0 : 1 });
      }}
      onRename={(slip, name) => patchPlayer(slip.id, { display_name: name })}
    />
  );
}
