/** Reads the tournament from links and QR codes such as `/event/sommerfest`. */
export function eventSlug(pathname: string) {
  const slug = /^\/event\/([^/]+)\/?$/i.exec(pathname)?.[1];
  if (!slug) return null;
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
