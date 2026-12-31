import { useState } from "react";
import type { Player } from "@/domain/tournament";
import { useApp } from "./app-context";
import { expectedPeople } from "./expected-people";
import { fairnessNote, roundStatus } from "./round-status";
import { SlipPicker } from "./SlipPicker";

const people = (count: number) => (count === 1 ? "1 Person" : `${count} Leute`);

/** Everybody in the tournament; tapping a slip means having a longer break. */
export function PeoplePage() {
  const { tournament } = useApp();
  const { data, change } = tournament;
  const { event, players, currentRound: round } = data;
  const [expected] = useState(() => (round ? 0 : expectedPeople(event.id)));
  const { policy } = roundStatus(data, 0);
  const active = players.filter((player) => player.active).length;
  const gaps = Math.max(0, expected - players.length);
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
      ? "Ab vier Leuten kann es losgehen."
      : away
        ? `${people(away)} ${away === 1 ? "setzt" : "setzen"} aus.`
        : gaps
          ? ""
          : "Wer aussetzt: Zettel antippen.";
  // Changes never touch slips that already lie on a court.
  const second = round
    ? policy.finalRound
      ? ""
      : `Gilt ab Runde ${round.round_number + 1}.`
    : active < 4 || gaps
      ? ""
      : fairnessNote(data);

  return (
    <SlipPicker
      title="Leute"
      slips={players.map((player) => ({
        id: player.id,
        name: player.display_name,
        active: player.active === 1,
      }))}
      hint={
        gaps
          ? `Noch ${gaps} ${gaps === 1 ? "Name" : "Namen"}`
          : active === 1
            ? "1 spielt mit"
            : `${active} spielen mit`
      }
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
      gaps={gaps}
      locked={policy.configurationLocked}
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
