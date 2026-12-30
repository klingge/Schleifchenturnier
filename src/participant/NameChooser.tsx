import { useMemo, useState } from "react";
import type { EventData } from "@/domain/tournament";
import { Bow } from "./art";

const collator = new Intl.Collator("de", {
  sensitivity: "base",
  numeric: true,
});

export function findPlayers<T extends { display_name: string }>(
  players: T[],
  query: string,
) {
  const wanted = query.trim().toLocaleLowerCase("de");
  return players
    .filter((player) =>
      player.display_name.toLocaleLowerCase("de").includes(wanted),
    )
    .sort((a, b) => collator.compare(a.display_name, b.display_name));
}

export function NameChooser({
  data,
  selected,
  onSelect,
  onWatch,
}: {
  data: EventData;
  selected: string;
  onSelect: (id: string) => void;
  onWatch: () => void;
}) {
  const [query, setQuery] = useState("");
  const players = useMemo(
    () => findPlayers(data.players, query),
    [data.players, query],
  );
  return (
    <main className="page">
      <svg aria-hidden="true" viewBox="0 0 390 130" className="page-bow">
        <Bow tied count="?" />
      </svg>
      <p className="page-event">{data.event.name}</p>
      <h1>Wer bist du?</h1>
      {data.players.length === 0 ? (
        <p>
          Noch ist niemand eingetragen. Neue Namen erscheinen hier von selbst.
        </p>
      ) : (
        <>
          <label className="search">
            <span>Name suchen</span>
            <input
              type="search"
              value={query}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {players.length ? (
            <ul className="names">
              {players.map((player) => (
                <li key={player.id}>
                  <button
                    type="button"
                    aria-current={player.id === selected || undefined}
                    onClick={() => onSelect(player.id)}
                  >
                    {player.display_name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Kein Name passt zu „{query.trim()}“. Frag die Turnierleitung,
              falls du fehlst.
            </p>
          )}
          {data.rounds.length > 0 && (
            <button type="button" className="watch" onClick={onWatch}>
              Nur die Rangliste ansehen
            </button>
          )}
        </>
      )}
    </main>
  );
}
