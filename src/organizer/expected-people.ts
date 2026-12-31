/**
 * How many people the plan was made for. Only this device needs it, to show
 * the empty places while the names are written down.
 */
const key = (eventId: string) => `erwartete-leute:${eventId}`;

export function expectPeople(eventId: string, count: number) {
  try {
    localStorage.setItem(key(eventId), String(count));
  } catch {
    // Without storage the list simply has no empty places.
  }
}

export function expectedPeople(eventId: string) {
  try {
    return Number(localStorage.getItem(key(eventId))) || 0;
  } catch {
    return 0;
  }
}
