
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type"
        }});
      }

      if (url.pathname === "/api/health") {
        return json({ ok: true, app: "ISP Movie Website", stage: "starter" });
      }

      if (url.pathname === "/api/movies" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, title, release_year, category, poster_url, description, play_url, download_url FROM movies ORDER BY title LIMIT 200"
        ).all();
        return json({ movies: results });
      }

      if (url.pathname === "/api/settings/live-tv" && request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT value FROM site_settings WHERE key = 'live_tv_url'"
        ).first();
        return json({ url: row?.value || "http://172.19.17.28" });
      }

      return json({ error: "Not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
