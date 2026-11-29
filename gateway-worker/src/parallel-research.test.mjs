import test from "node:test";
import assert from "node:assert/strict";
import { handleParallelSearch, handleParallelExtract, safePublicHttpsUrl } from "./parallel-research.mjs";

const env = { PARALLEL_API_KEY: "test-parallel-key-not-real" };
const okFetch = async (url, init) => {
  assert.match(url, /^https:\/\/api\.parallel\.ai\/v1\//);
  assert.equal(init.headers["x-api-key"], env.PARALLEL_API_KEY);
  return new Response(JSON.stringify({ search_id: "test-search", results: [{ url: "https://example.com", title: "Example", excerpts: ["evidence"] }] }), { status: 200 });
};

test("search sends objective and keyword queries to v1 API", async () => {
  let sent;
  const response = await handleParallelSearch(new Request("https://gateway.test/admin/research/search", {
    method: "POST", body: JSON.stringify({ objective: "Find current market evidence", search_queries: ["SMB AI agent pricing", "AI automation buyers"] }),
  }), env, async (url, init) => { sent = JSON.parse(init.body); return okFetch(url, init); });
  assert.equal(response.status, 200);
  assert.equal(sent.search_queries.length, 2);
  assert.equal((await response.json()).ok, true);
});

test("rejects malformed search requests", async () => {
  const response = await handleParallelSearch(new Request("https://gateway.test", { method: "POST", body: JSON.stringify({ objective: "short", search_queries: [] }) }), env, okFetch);
  assert.equal(response.status, 400);
});

test("extract allows public HTTPS URLs and blocks private or non-HTTPS targets", () => {
  assert.equal(safePublicHttpsUrl("https://example.com/report"), true);
  assert.equal(safePublicHttpsUrl("http://example.com"), false);
  assert.equal(safePublicHttpsUrl("https://localhost/admin"), false);
  assert.equal(safePublicHttpsUrl("https://192.168.1.2/"), false);
  assert.equal(safePublicHttpsUrl("https://example.local/"), false);
});

test("extract deduplicates URLs and calls the v1 extract endpoint", async () => {
  let sent;
  const response = await handleParallelExtract(new Request("https://gateway.test/admin/research/extract", {
    method: "POST", body: JSON.stringify({ objective: "Read the official integration guide", urls: ["https://example.com/docs", "https://example.com/docs"] }),
  }), env, async (url, init) => { assert.match(url, /\/v1\/extract$/); sent = JSON.parse(init.body); return okFetch(url, init); });
  assert.equal(response.status, 200);
  assert.equal(sent.urls.length, 1);
});

test("fails closed when the provider key is not configured", async () => {
  const response = await handleParallelSearch(new Request("https://gateway.test", {
    method: "POST", body: JSON.stringify({ objective: "Find current market evidence", search_queries: ["AI agent market"] }),
  }), {}, okFetch);
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "research_provider_not_configured");
});

test("does not expose provider response body or credentials on upstream failure", async () => {
  const response = await handleParallelSearch(new Request("https://gateway.test", {
    method: "POST", body: JSON.stringify({ objective: "Find current market evidence", search_queries: ["AI agent market"] }),
  }), env, async () => new Response("sensitive provider error with secret", { status: 401 }));
  const body = await response.text();
  assert.equal(response.status, 502);
  assert.equal(body.includes("secret"), false);
});
