// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ScoreSelection } from "./ScoreSelection";
afterEach(cleanup);
const show = () => {
  const save = vi.fn();
  render(
    <ScoreSelection
      court="Platz 1"
      teamA="Anna & Ben"
      teamB="Clara & David"
      value={{ teamA: 6, teamB: 4 }}
      onChange={save}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Spielstand für Platz 1 wählen" }),
  );
  return save;
};
describe("Zahlenauswahl", () => {
  it("does not save an intermediate pair, cancellation or a draw", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    expect(screen.getByRole("alert").textContent).toContain("Unentschieden");
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(save).not.toHaveBeenCalled();
  });
  it("commits exactly one complete pair and supports large values without a textbox", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "Weitere Zahlen" }));
    expect(screen.queryByRole("textbox")).toBeNull();
    for (const digit of [1, 2, 3])
      fireEvent.click(screen.getByRole("button", { name: String(digit) }));
    fireEvent.click(
      screen.getByRole("button", { name: "Letzte Ziffer löschen" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "12" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 124, teamB: 12 });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
