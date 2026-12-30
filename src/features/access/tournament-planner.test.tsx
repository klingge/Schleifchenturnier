// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FairnessHint } from "@/features/admin/FairnessHint";
import { TournamentPlanner } from "./TournamentPlanner";

afterEach(cleanup);
const enter = (label: string, value: number) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("TournamentPlanner", () => {
  it("passes the chosen suggestion on", () => {
    const onSelect = vi.fn();
    render(
      <TournamentPlanner rounds={null} roundMinutes={20} onSelect={onSelect} />,
    );
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    enter("Plätze", 5);
    enter("Leute", 23);
    const plans = screen.getAllByRole("radio");
    expect(plans).toHaveLength(3);
    expect(plans[0].textContent).toContain(
      "Alle spielen 8× und setzen 2× aus · 5 Plätze, in 4 Runden nur 4",
    );
    expect(plans[0].textContent).toContain("Dauert 3:15 statt 3:00 Stunden");
    fireEvent.click(plans[0]);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ rounds: 10, roundMinutes: 15 }),
    );
  });

  it("says openly what deviates", () => {
    render(
      <TournamentPlanner rounds={null} roundMinutes={20} onSelect={vi.fn()} />,
    );
    enter("Plätze", 1);
    enter("Leute", 5);
    enter("Dauer in Minuten", 60);
    expect(screen.getByText("Dauert 1:35 statt 1:00 Stunden")).toBeTruthy();
    expect(screen.getByText("Geht nur mit 4 statt 5 Leuten auf")).toBeTruthy();
  });
});

describe("FairnessHint", () => {
  const hint = (players: number, courts: number, planned: number | null) =>
    render(
      <FairnessHint
        plays={Array<number>(players).fill(0)}
        courts={courts}
        completedRounds={0}
        plannedRounds={planned}
      />,
    ).container.textContent;

  it.each([
    [5, 1, null, "wenn du nach Runde 5 oder 10 aufhörst"],
    [23, 5, null, "in den Einstellungen 5, 6 oder 10 Runden festlegst"],
    [23, 5, 5, "Nach Runde 5 haben alle gleich oft gespielt."],
    [23, 5, 6, "nur 4 statt 5 Plätze"],
    [23, 5, 7, "Mit 5, 6 oder 10 Runden geht es auf"],
  ])("explains %i people on %i courts with plan %s", (p, c, plan, text) => {
    expect(hint(p, c, plan)).toContain(text);
  });

  it("stays silent when nobody has to sit out", () => {
    expect(hint(12, 3, 7)).toBe("");
  });
});
