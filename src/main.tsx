import { eventSlug } from "./participant/event-path";

// Two separate apps share one address: participants never load the
// organizer's code or styles, and the other way round.
const root = document.getElementById("root")!;
const slug = eventSlug(window.location.pathname);

if (slug)
  void import("./participant/mount").then(({ mount }) => mount(root, slug));
else void import("./admin-mount").then(({ mount }) => mount(root));
