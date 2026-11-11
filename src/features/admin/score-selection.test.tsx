// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ScoreSelection } from "./ScoreSelection";
import type { ScoreDraft } from "./results/result-model";
afterEach(cleanup);
function show(
  value: ScoreDraft = { teamA: 6, teamB: 4 },
  save = vi.fn<(score: ScoreDraft) => Promise<void>>().mockResolvedValue(),
) {
  render(
    <ScoreSelection
      court="Platz 1"
      teamA="Anna & Ben"
      teamB="Clara & David"
      value={value}
      onSave={save}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: `Ergebnis für Platz 1 ${value.teamA === null ? "eintragen" : "bearbeiten"}`,
    }),
  );
  return save;
}
const choose = (n: number) =>
  fireEvent.click(screen.getByRole("button", { name: String(n) }));
const team = (name = "Anna & Ben") =>
  screen.getByRole("button", { name: `Spielstand für ${name} wählen` });
const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: "Ergebnis speichern" }));
describe("Explicit score selection", () => {
  it("prefills both scores and changes only the selected side until confirmation", async () => {
    const save = show();
    expect(team().textContent).toContain("6");
    expect(team("Clara & David").textContent).toContain("4");
    choose(5);
    expect(save).not.toHaveBeenCalled();
    expect(team("Clara & David").textContent).toContain("4");
    submit();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 5, teamB: 4 });
  });
  it("keeps a new result empty and allows selecting the second team first", async () => {
    const save = show({ teamA: null, teamB: null });
    expect(screen.getAllByText("–")).toHaveLength(2);
    expect(
      (
        screen.getByRole("button", {
          name: "Ergebnis speichern",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    fireEvent.click(team("Clara & David"));
    choose(6);
    choose(0);
    expect(save).not.toHaveBeenCalled();
    submit();
    await waitFor(() =>
      expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 0, teamB: 6 }),
    );
  });
  it("retains a draw for correction without enabling saving", () => {
    const save = show();
    choose(4);
    expect(screen.getByRole("alert").textContent).toContain("Unentschieden");
    expect(
      (
        screen.getByRole("button", {
          name: "Ergebnis speichern",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    choose(5);
    expect(team("Clara & David").textContent).toContain("4");
    expect(save).not.toHaveBeenCalled();
  });
  it("supports large numbers locally without opening the phone keyboard", async () => {
    const save = show({ teamA: null, teamB: null });
    expect(screen.queryByRole("button", { name: "7" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Weitere Zahlen" }));
    expect(screen.queryByRole("textbox")).toBeNull();
    for (const n of [1, 2, 3]) choose(n);
    fireEvent.click(
      screen.getByRole("button", { name: "Letzte Ziffer löschen" }),
    );
    choose(4);
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    choose(6);
    expect(save).not.toHaveBeenCalled();
    submit();
    await waitFor(() =>
      expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 124, teamB: 6 }),
    );
  });
  it.each(["Abbrechen", "Escape", "Schließen"])(
    "discards unsaved changes via %s and restores the supplied scores",
    async (action) => {
      const save = show();
      choose(5);
      if (action === "Escape")
        fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      else fireEvent.click(screen.getByRole("button", { name: action }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(save).not.toHaveBeenCalled();
      fireEvent.click(
        screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
      );
      expect(team().textContent).toContain("6");
      expect(team("Clara & David").textContent).toContain("4");
    },
  );
  it("keeps values on failure, prevents duplicate submissions, and closes only after a successful retry", async () => {
    let resolve!: () => void;
    const pending = new Promise<void>((r) => {
      resolve = r;
    });
    const save = vi
      .fn<(score: ScoreDraft) => Promise<void>>()
      .mockRejectedValueOnce(new Error("Bitte Verbindung prüfen."))
      .mockReturnValueOnce(pending);
    show(undefined, save);
    choose(5);
    submit();
    await screen.findByText("Bitte Verbindung prüfen.");
    expect(team().textContent).toContain("5");
    const button = screen.getByRole("button", { name: "Ergebnis speichern" });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("button", { name: "5" }).matches(":disabled")).toBe(
      true,
    );
    expect(save).toHaveBeenCalledTimes(2);
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
