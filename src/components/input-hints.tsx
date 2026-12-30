import { FieldDescription } from "@/components/ui/field";
import { validRoundDuration } from "@/domain/event-rules";

export function TextLengthHint({
  id,
  length,
  limit = 40,
}: {
  id: string;
  length: number;
  limit?: number;
}) {
  return (
    <FieldDescription id={id} aria-live="polite">
      {length >= limit
        ? `Zeichenlimit erreicht: höchstens ${limit} Zeichen.`
        : `Höchstens ${limit} Zeichen.`}
    </FieldDescription>
  );
}

export function DurationHint({ id, value }: { id: string; value: number }) {
  const valid = validRoundDuration(value);
  return (
    <FieldDescription
      id={id}
      role={valid ? undefined : "alert"}
      className={valid ? undefined : "text-destructive"}
    >
      {valid
        ? "1 bis 240 Minuten, nur ganze Zahlen."
        : "Bitte eine ganze Rundendauer von 1 bis 240 Minuten eingeben."}
    </FieldDescription>
  );
}
