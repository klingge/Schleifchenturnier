import { Board, MainButton, Sheet } from "./parts";

export function RetryPage({ text, retry }: { text: string; retry(): void }) {
  return (
    <Board>
      <Sheet title={<h1 className="titel">Schleifchenturnier</h1>}>
        <p className="liste text" role="alert">
          {text}
        </p>
      </Sheet>
      <div className="unten">
        <MainButton onClick={retry}>Noch einmal</MainButton>
      </div>
    </Board>
  );
}
