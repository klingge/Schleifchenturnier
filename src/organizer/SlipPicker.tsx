import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "./app-context";
import { MainButton, NameSlip, QuietButton, Sheet } from "./parts";

export type Slip = { id: string; name: string; active: boolean };

const same = (a: string, b: string) =>
  a.trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");

/**
 * Slips one can add, strike through by tapping, and rename. Used for people
 * as well as for courts.
 */
export function SlipPicker({
  title,
  slips,
  hint,
  notes,
  placeholder,
  inputLabel,
  suggestion = "",
  states,
  gaps = 0,
  limit = Infinity,
  locked,
  onAdd,
  onToggle,
  onRename,
}: {
  title: string;
  slips: Slip[];
  hint: string;
  notes: ReactNode;
  placeholder: string;
  inputLabel: string;
  /** Used when one adds without having typed a name. */
  suggestion?: string;
  states: { on: string; off: string };
  gaps?: number;
  limit?: number;
  locked: boolean;
  onAdd(name: string): Promise<boolean>;
  onToggle(slip: Slip): void;
  onRename(slip: Slip, name: string): Promise<boolean>;
}) {
  const { base } = useApp();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [refusal, setRefusal] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [chosen, setChosen] = useState<Slip | null>(null);
  const [known] = useState(() => new Set(slips.map((slip) => slip.id)));
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const count = useRef(slips.length);

  useEffect(() => {
    if (slips.length > count.current && list.current && !gaps)
      list.current.scrollTop = list.current.scrollHeight;
    count.current = slips.length;
  }, [slips.length, gaps]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const name =
      text.trim().replace(/\s+/g, " ") || (renaming ? "" : suggestion);
    if (!name || (renaming && !chosen)) return input.current?.focus();
    const taken = slips.find(
      (slip) => same(slip.name, name) && slip.id !== chosen?.id,
    );
    if (taken) return setRefusal(`${taken.name} ist schon da`);
    if (!renaming && slips.length >= limit)
      return setRefusal(`Mehr als ${limit} geht nicht`);
    setRefusal("");
    setText("");
    const saved =
      renaming && chosen
        ? chosen.name === name || onRename(chosen, name)
        : onAdd(name);
    setChosen(null);
    // A name that was not saved must not have to be typed again.
    void Promise.resolve(saved).then((ok) => {
      if (!ok) setText((current) => current || name);
    });
    if (!suggestion || renaming) input.current?.focus();
  }

  function tap(slip: Slip) {
    setRefusal("");
    if (!renaming) return onToggle(slip);
    setChosen(slip);
    setText(slip.name);
    input.current?.focus();
  }

  return (
    <>
      <Sheet
        title={<h1 className="titel">{title}</h1>}
        hint={refusal || hint}
        alarm={Boolean(refusal)}
      >
        {!locked && (
          <form className="eingabe" onSubmit={submit}>
            <input
              ref={input}
              className="feld"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setRefusal("");
              }}
              aria-label={renaming ? "Neuer Name" : inputLabel}
              placeholder={
                renaming ? "Zettel antippen" : suggestion || placeholder
              }
              maxLength={40}
              autoComplete="off"
              autoCapitalize="words"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
            />
            <QuietButton type="submit">
              {renaming ? "Ändern" : "Dazu"}
            </QuietButton>
          </form>
        )}
        <div className="liste leute" ref={list}>
          {slips.map((slip, index) => (
            <NameSlip
              // The server's id replaces a preliminary one; the slip stays put.
              key={known.has(slip.id) ? slip.id : `neu:${slip.name}`}
              name={slip.name}
              index={index}
              crossed={!slip.active}
              fresh={!known.has(slip.id)}
              picked={chosen?.id === slip.id}
              pressed={renaming ? undefined : slip.active}
              label={
                renaming
                  ? `${slip.name} umbenennen`
                  : `${slip.name}, ${slip.active ? states.on : states.off}`
              }
              disabled={locked}
              onClick={() => tap(slip)}
            />
          ))}
          {Array.from({ length: gaps }, (_, index) => (
            <span key={index} aria-hidden="true" className="luecke" />
          ))}
        </div>
      </Sheet>
      <div className="unten">
        <MainButton onClick={() => void navigate(base)}>Fertig</MainButton>
        <p className="notiz" aria-live="polite">
          {renaming ? "Zettel antippen und neu beschriften." : notes}
        </p>
        {!locked && slips.length > 0 && (
          <div className="zweit">
            <QuietButton
              onClick={() => {
                setRenaming(!renaming);
                setChosen(null);
                setText("");
                setRefusal("");
              }}
            >
              {renaming ? "Namen passen" : "Namen ändern"}
            </QuietButton>
          </div>
        )}
      </div>
    </>
  );
}
