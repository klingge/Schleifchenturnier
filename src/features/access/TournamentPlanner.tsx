import { useId, useMemo, useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  suggestPlans,
  type PlanInput,
  type TournamentPlan,
} from "@/domain/fair-play";

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function courtSummary(plan: TournamentPlan) {
  const most = Math.max(...plan.courtsPerRound);
  const fewer = plan.courtsPerRound.filter((used) => used < most).length;
  return fewer === 0
    ? `immer ${plural(most, "Platz", "Plätze")}`
    : `${plural(most, "Platz", "Plätze")}, in ${plural(fewer, "Runde", "Runden")} nur ${most - 1}`;
}

const hours = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

function deviation(plan: TournamentPlan, input: PlanInput) {
  if (plan.fit === "duration")
    return `Dauert ${hours(plan.totalMinutes)} statt ${hours(input.totalMinutes)} Stunden`;
  if (plan.fit === "players")
    return `Geht nur mit ${plan.players} statt ${input.players} Leuten auf`;
  return null;
}

const fields = [
  { key: "courts", label: "Plätze", min: 1, max: 13, step: 1 },
  { key: "players", label: "Leute", min: 4, max: 200, step: 1 },
  {
    key: "totalMinutes",
    label: "Dauer in Minuten",
    min: 30,
    max: 720,
    step: 5,
  },
] as const;

export function TournamentPlanner({
  rounds,
  roundMinutes,
  onSelect,
  disabled = false,
}: {
  rounds: number | null;
  roundMinutes: number;
  onSelect(plan: TournamentPlan): void;
  disabled?: boolean;
}) {
  const id = useId();
  const [input, setInput] = useState<PlanInput>({
    courts: NaN,
    players: NaN,
    totalMinutes: 180,
  });
  const complete = fields.every(
    ({ key, min, max }) =>
      Number.isInteger(input[key]) && input[key] >= min && input[key] <= max,
  );
  const plans = useMemo(
    () => (complete ? suggestPlans(input) : []),
    [complete, input],
  );
  const selected = plans.findIndex(
    (plan) => plan.rounds === rounds && plan.roundMinutes === roundMinutes,
  );
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {fields.map(({ key, label, min, max, step }) => (
          <Field key={key} data-disabled={disabled}>
            <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
            <Input
              id={`${id}-${key}`}
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={step}
              value={Number.isNaN(input[key]) ? "" : input[key]}
              disabled={disabled}
              onChange={(event) =>
                setInput({ ...input, [key]: event.target.valueAsNumber })
              }
            />
          </Field>
        ))}
      </div>
      {!complete ? (
        <FieldDescription>
          Trag Plätze und Leute ein, dann schlagen wir Rundenzahlen vor, bei
          denen alle gleich oft spielen.
        </FieldDescription>
      ) : plans.length === 0 ? (
        <FieldDescription role="status">
          In dieser Zeit können nicht alle gleich oft spielen. Plane mehr Zeit
          oder einen weiteren Platz ein.
        </FieldDescription>
      ) : (
        <Field data-disabled={disabled}>
          <FieldLabel id={`${id}-plans`}>
            Vorschläge, bei denen alle gleich oft spielen
          </FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            orientation="vertical"
            aria-labelledby={`${id}-plans`}
            className="w-full"
            disabled={disabled}
            value={selected < 0 ? "" : String(selected)}
            onValueChange={(value) => {
              if (value) onSelect(plans[Number(value)]);
            }}
          >
            {plans.map((plan, index) => {
              const note = deviation(plan, input);
              return (
                <ToggleGroupItem
                  key={`${plan.players}-${plan.rounds}`}
                  value={String(index)}
                  className="h-auto w-full flex-col items-start gap-1 px-3 py-2 text-left whitespace-normal!"
                >
                  <strong>
                    {plural(plan.rounds, "Runde", "Runden")} mit je{" "}
                    {plan.roundMinutes} Minuten
                  </strong>
                  <span>
                    Alle spielen {plan.gamesPerPlayer}× und setzen{" "}
                    {plan.sitOutsPerPlayer === 0
                      ? "nie"
                      : `${plan.sitOutsPerPlayer}×`}{" "}
                    aus · {courtSummary(plan)}
                  </span>
                  {note && <span>{note}</span>}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          <FieldDescription>
            Die Gesamtdauer ist geschätzt, mit etwas Luft zwischen den Runden.
            Rundendauer und Rundenzahl kannst du unten ändern.
          </FieldDescription>
        </Field>
      )}
    </>
  );
}
