import assert from "node:assert/strict";
import test from "node:test";
import worker, { sendExecutionDecision } from "../src/worker.js";

const assets = { fetch: () => new Response("<!doctype html><title>App</title>", { headers: { "content-type": "text/html" } }) };

test("Worker exposes honest capabilities and protects mutation boundaries", async () => {
  const env = { ASSETS: assets };
  const health = await worker.fetch(new Request("https://app.example/api/health"), env);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).capabilities.storage, false);

  const bootstrap = await worker.fetch(new Request("https://app.example/api/bootstrap"), env);
  assert.equal(bootstrap.status, 200);
  assert.match((await bootstrap.json()).unavailable, /STATE_DB/);

  const mutation = await worker.fetch(new Request("https://app.example/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ actionId: "sync-state", expectedRevision: 0, input: { state: {} } })
  }), env);
  assert.equal(mutation.status, 403);

  const asset = await worker.fetch(new Request("https://app.example/agent.html"), env);
  assert.match(asset.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(asset.headers.get("x-content-type-options"), "nosniff");
});

test("approved Gmail sends never auto-repeat an uncertain or accepted execution", () => {
  assert.equal(sendExecutionDecision(null), "reserve");
  assert.equal(sendExecutionDecision({ status: "pending" }), "block");
  assert.equal(sendExecutionDecision({ status: "sent" }), "reconcile");
  assert.equal(sendExecutionDecision({ status: "completed" }), "replay");
});
