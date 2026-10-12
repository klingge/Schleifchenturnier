// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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
    screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
  );
  return save;
};
describe("Zahlenauswahl", () => {
  it("does not save an intermediate pair, cancellation or a draw", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "6" }));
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
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 124, teamB: 6 });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("offers only 0 to 6 directly and can start with the second team", () => {
    const save = show();
    expect(screen.queryByRole("button", { name: "7" })).toBeNull();
    expect(screen.queryByRole("button", { name: "12" })).toBeNull();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Spielstand für Clara & David wählen",
      }),
    );
    expect(
      screen
        .getByRole("button", { name: "Spielstand für Clara & David wählen" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    expect(save).not.toHaveBeenCalled();
    expect(
      screen
        .getByRole("button", { name: "Spielstand für Anna & Ben wählen" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "0" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 0, teamB: 6 });
  });
  it("retains selected values when switching teams and allows revising a selected value", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Spielstand für Anna & Ben wählen" }),
    );
    expect(
      screen.getByRole("button", { name: "Spielstand für Anna & Ben wählen" })
        .textContent,
    ).toContain("4");
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Spielstand für Anna & Ben wählen" }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Spielstand für Clara & David wählen",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 6, teamB: 2 });
  });
  it("allows correcting either side of a draw without losing the other number", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Spielstand für Anna & Ben wählen" }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 4, teamB: 3 });
  });
  it("uses the custom pad for 7 and resets its unfinished digits on team changes", () => {
    const save = show();
    fireEvent.click(screen.getByRole("button", { name: "Weitere Zahlen" }));
    fireEvent.click(screen.getByRole("button", { name: "9" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Spielstand für Clara & David wählen",
      }),
    );
    expect(screen.queryByRole("button", { name: "9" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Weitere Zahlen" }));
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    fireEvent.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "6" }));
    expect(save).toHaveBeenCalledExactlyOnceWith({ teamA: 6, teamB: 7 });
  });
  it.each(["Escape", "close"])(
    "discards the local pair on %s and reopens empty",
    async (action) => {
      const save = show();
      fireEvent.click(screen.getByRole("button", { name: "5" }));
      if (action === "Escape")
        fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      else fireEvent.click(screen.getByRole("button", { name: "Schließen" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(save).not.toHaveBeenCalled();
      fireEvent.click(
        screen.getByRole("button", { name: "Ergebnis für Platz 1 bearbeiten" }),
      );
      expect(
        screen.getByRole("button", { name: "Spielstand für Anna & Ben wählen" })
          .textContent,
      ).toContain("–");
      expect(
        screen.getByRole("button", {
          name: "Spielstand für Clara & David wählen",
        }).textContent,
      ).toContain("–");
    },
  );
});
