const API = "https://api.parallel.ai/v1";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function validObjective(value) {
  return typeof value === "string" && value.trim().length >= 8 && value.trim().length <= 2000;
}

function safePublicHttpsUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password) return false;
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (/^(127\\.|10\\.|192\\.168\\.|169\\.254\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)/.test(host)) return false;
    if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) return false;
    return host.includes(".");
  } catch (_) {
    return false;
  }
}

async function callParallel(path, payload, env, fetchImpl = fetch) {
  const key = env && env.PARALLEL_API_KEY;
  if (typeof key !== "string" || key.length < 12) {
    return json({ ok: false, error: "research_provider_not_configured" }, 503);
  }
  let response;
  try {
    response = await fetchImpl(API + path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
  } catch (_) {
    return json({ ok: false, error: "research_provider_unavailable" }, 502);
  }
  if (!response.ok) {
    return json({ ok: false, error: "research_provider_error", provider_status: response.status }, 502);
  }
  const data = await response.json().catch(() => null);
  if (!data || !Array.isArray(data.results)) {
    return json({ ok: false, error: "research_provider_invalid_response" }, 502);
  }
  return json({ ok: true, results: data.results, search_id: data.search_id || null });
}

export async function handleParallelSearch(req, env, fetchImpl = fetch) {
  let body;
  try { body = await req.json(); } catch (_) { return json({ ok: false, error: "invalid_json" }, 400); }
  if (!validObjective(body.objective)) return json({ ok: false, error: "invalid_objective" }, 400);
  if (!Array.isArray(body.search_queries) || body.search_queries.length < 1 || body.search_queries.length > 6 ||
      body.search_queries.some((q) => typeof q !== "string" || q.trim().length < 3 || q.trim().length > 120)) {
    return json({ ok: false, error: "invalid_search_queries" }, 400);
  }
  const payload = {
    objective: body.objective.trim(),
    search_queries: body.search_queries.map((q) => q.trim()),
  };
  return callParallel("/search", payload, env, fetchImpl);
}

export async function handleParallelExtract(req, env, fetchImpl = fetch) {
  let body;
  try { body = await req.json(); } catch (_) { return json({ ok: false, error: "invalid_json" }, 400); }
  if (!validObjective(body.objective)) return json({ ok: false, error: "invalid_objective" }, 400);
  if (!Array.isArray(body.urls) || body.urls.length < 1 || body.urls.length > 20 ||
      body.urls.some((url) => !safePublicHttpsUrl(url))) {
    return json({ ok: false, error: "invalid_public_https_urls" }, 400);
  }
  const payload = {
    objective: body.objective.trim(),
    urls: [...new Set(body.urls)],
  };
  return callParallel("/extract", payload, env, fetchImpl);
}

export { safePublicHttpsUrl };
