import type { Court } from "@/domain/tournament";
import { useNavigate } from "react-router-dom";
import { useApp } from "./app-context";
import { roundStatus } from "./round-status";
import { SlipPicker } from "./SlipPicker";

const MAX_COURTS = 13;

export function CourtsPage() {
  const { tournament, base } = useApp();
  const navigate = useNavigate();
  const { data, change } = tournament;
  const { event, courts, currentRound: round } = data;
  const { policy } = roundStatus(data, 0);
  const active = courts.filter((court) => court.active).length;
  const taken = new Set(courts.map((court) => court.name));
  const next = Array.from(
    { length: courts.length + 1 },
    (_, index) => `Platz ${index + 1}`,
  ).find((name) => !taken.has(name))!;

  const patchCourt = (id: string, values: Partial<Court>) =>
    change({
      path: `/admin/courts/${id}`,
      method: "PATCH",
      body: {
        ...(values.name !== undefined && { name: values.name }),
        ...(values.active !== undefined && { active: values.active === 1 }),
      },
      patch: (current) => ({
        ...current,
        courts: current.courts.map((court) =>
          court.id === id ? { ...court, ...values } : court,
        ),
      }),
    });

  return (
    <SlipPicker
      title="Plätze"
      slips={courts.map((court) => ({
        id: court.id,
        name: court.name,
        active: court.active === 1,
      }))}
      hint={`${active} ${active === 1 ? "Platz" : "Plätze"}`}
      notes={
        policy.configurationLocked ? (
          "Das Turnier ist beendet."
        ) : (
          <>
            Fällt ein Platz aus: Zettel antippen.
            {round && !policy.finalRound && (
              <>
                <br />
                Gilt ab Runde {round.round_number + 1}.
              </>
            )}
          </>
        )
      }
      placeholder="Welcher Platz kommt dazu?"
      suggestion={courts.length < MAX_COURTS ? next : ""}
      inputLabel="Name des Platzes"
      states={{ on: "wird bespielt", off: "fällt aus" }}
      limit={MAX_COURTS}
      locked={policy.configurationLocked}
      onDone={() => void navigate(base)}
      onAdd={(name) =>
        change({
          path: `/admin/events/${event.id}/courts`,
          method: "POST",
          body: { name },
          patch: (current) => ({
            ...current,
            // An answer in between may already contain the new slip.
            courts: [
              ...current.courts.filter((item) => item.name !== name),
              {
                id: `neu:${name}`,
                name,
                position: current.courts.length + 1,
                active: 1,
              },
            ],
          }),
        })
      }
      onToggle={(slip) => {
        if (!slip.id.startsWith("neu:"))
          void patchCourt(slip.id, { active: slip.active ? 0 : 1 });
      }}
      onRename={(slip, name) => patchCourt(slip.id, { name })}
    />
  );
}
