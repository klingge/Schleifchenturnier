import { useEffect, useState } from "react";
import {
  getBrowserPlayerStorage,
  readPublicPlayerSelection,
  writePublicPlayerSelection,
} from "@/public-player-selection";
import { Bow } from "./art";
import { EventScene } from "./EventScene";
import { NameChooser } from "./NameChooser";
import { useEventData } from "./use-event-data";

export function ParticipantApp({ slug }: { slug: string }) {
  const { data, error, offline, reload } = useEventData(slug);
  const [selected, setSelected] = useState(() =>
    readPublicPlayerSelection(getBrowserPlayerStorage(), slug),
  );
  const [view, setView] = useState<"own" | "names" | "watch">("own");
  const [retrying, setRetrying] = useState(false);
  const eventName = data?.event.name;

  useEffect(() => {
    if (eventName) document.title = eventName;
  }, [eventName]);

  const player = data?.players.find((entry) => entry.id === selected);
  useEffect(() => {
    // The remembered person was removed from the tournament.
    if (data && selected && !player) {
      setSelected("");
      writePublicPlayerSelection(getBrowserPlayerStorage(), slug, "");
    }
  }, [data, selected, player, slug]);

  if (!data)
    return (
      <main className="page page-message">
        <svg aria-hidden="true" viewBox="0 0 390 130" className="page-bow">
          <Bow tied={!error} />
        </svg>
        {error ? (
          <div role="alert">
            <h1>Das klappt gerade nicht</h1>
            <p>{error}</p>
            <button
              type="button"
              className="primary"
              disabled={retrying}
              onClick={() => {
                setRetrying(true);
                void reload().finally(() => setRetrying(false));
              }}
            >
              {retrying ? "Lädt …" : "Erneut versuchen"}
            </button>
          </div>
        ) : (
          <p role="status">Dein Turnier wird geladen …</p>
        )}
      </main>
    );

  if (view === "watch" || (view === "own" && player))
    return (
      <EventScene
        key={view === "own" ? player?.id : "watch"}
        data={data}
        player={view === "own" ? player : undefined}
        offline={offline}
        onChangeName={() => setView("names")}
      />
    );

  return (
    <NameChooser
      data={data}
      selected={selected}
      onSelect={(id) => {
        setSelected(id);
        writePublicPlayerSelection(getBrowserPlayerStorage(), slug, id);
        setView("own");
      }}
      onWatch={() => setView("watch")}
    />
  );
}
