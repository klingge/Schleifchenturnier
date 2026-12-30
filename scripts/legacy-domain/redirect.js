/* global URL, Response */
export default {
  fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }
    const url = new URL(request.url);
    url.protocol = "https:";
    url.hostname = "sga-schleifchenturnier.sga-events.workers.dev";
    url.port = "";
    return Response.redirect(url.href, 302);
  },
};
