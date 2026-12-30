import "./participant.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ParticipantApp } from "./ParticipantApp";

export function mount(root: HTMLElement, slug: string) {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", "#bfe0f2");
  createRoot(root).render(
    <StrictMode>
      <ParticipantApp slug={slug} />
    </StrictMode>,
  );
}
