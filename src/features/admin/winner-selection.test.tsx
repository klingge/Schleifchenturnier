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
import type { Winner } from "@/domain/tournament";
import { WinnerSelection } from "./WinnerSelection";
import type { WinnerDraft } from "./results/result-model";
afterEach(cleanup);
function show(
  value: WinnerDraft = "teamA",
  save = vi.fn<(winner: Winner) => Promise<void>>().mockResolvedValue(),
) {
  render(
    <WinnerSelection
      court="Platz 1"
      teamA="Anna & Ben"
      teamB="Clara & David"
      value={value}
      onSave={save}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: `Ergebnis für Platz 1 ${value ? "bearbeiten" : "eintragen"}`,
    }),
  );
  return save;
}
const team = (name = "Anna & Ben") =>
  screen.getByRole("button", { name: `${name} als Sieger wählen` });
const pressed = (name?: string) => team(name).getAttribute("aria-pressed");
const submitButton = () =>
  screen.getByRole("button", {
    name: "Ergebnis speichern",
  }) as HTMLButtonElement;
describe("Explicit winner selection", () => {
  it("prefills the winner and changes it only on confirmation", async () => {
    const save = show();
    expect(pressed()).toBe("true");
    fireEvent.click(team("Clara & David"));
    expect(pressed()).toBe("false");
    expect(pressed("Clara & David")).toBe("true");
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(save).toHaveBeenCalledExactlyOnceWith("teamB");
  });
  it("starts a new result without a winner and requires a choice", async () => {
    const save = show(null);
    expect(screen.queryByRole("button", { pressed: true })).toBeNull();
    expect(submitButton().disabled).toBe(true);
    fireEvent.click(team());
    fireEvent.click(submitButton());
    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith("teamA"));
  });
  it.each(["Abbrechen", "Escape", "Schließen"])(
    "discards an unsaved choice via %s",
    async (action) => {
      const save = show();
      fireEvent.click(team("Clara & David"));
      if (action === "Escape")
        fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      else fireEvent.click(screen.getByRole("button", { name: action }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(save).not.toHaveBeenCalled();
      fireEvent.click(
        screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
      );
      expect(pressed()).toBe("true");
    },
  );
  it("keeps the choice on failure, prevents duplicate submissions, and closes only after a successful retry", async () => {
    let resolve!: () => void;
    const pending = new Promise<void>((r) => {
      resolve = r;
    });
    const save = vi
      .fn<(winner: Winner) => Promise<void>>()
      .mockRejectedValueOnce(new Error("Bitte Verbindung prüfen."))
      .mockReturnValueOnce(pending);
    show(null, save);
    fireEvent.click(team("Clara & David"));
    fireEvent.click(submitButton());
    await screen.findByText("Bitte Verbindung prüfen.");
    expect(pressed("Clara & David")).toBe("true");
    const button = submitButton();
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(team().matches(":disabled")).toBe(true);
    expect(save).toHaveBeenCalledTimes(2);
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
