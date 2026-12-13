import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const origin = "http://127.0.0.1:5186";

async function get(path, status, contentType) {
  const response = await fetch(new URL(path, origin), {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, status, path);
  assert.equal(
    response.headers.get("content-type")?.split(";")[0],
    contentType,
  );
  return response;
}

test("the host serves the current web build", async () => {
  const index = await readFile(
    new URL("../../web/dist/index.html", import.meta.url),
    "utf8",
  );
  assert.equal(await (await get("/", 200, "text/html")).text(), index);
});

test("each recovery attempt starts from the original overload", async () => {
  for (const [query, expected] of [
    ["", [40, 80]],
    ["?capacity=100", [40, 80, 80, 80]],
    ["?capacity=140", [40, 80, 40, 0]],
    ["", [40, 80]],
  ]) {
    const response = await get(
      "/api/recovery" + query,
      200,
      "application/json",
    );
    const samples = await response.json();
    assert.deepEqual(
      samples.map((sample) => sample.waiting),
      expected,
      query,
    );
  }
});

test("an unsupported capacity returns a field error", async () => {
  const response = await get(
    "/api/recovery?capacity=120",
    400,
    "application/problem+json",
  );
  const problem = await response.json();
  assert.ok(problem.errors.capacity.length > 0);
});

test("site readings expose a queue without giving away the diagnosis", async () => {
  for (const [site, stalled] of [["north", "store"], ["south", "gateway"]]) {
    const response = await get(
      `/api/incident?site=${site}&version=1&tick=2`,
      200,
      "application/json",
    );
    const run = await response.json();
    assert.equal(run.frames.length, 2);
    assert.equal(run.frames[1][stalled].waiting, 80);
    assert.equal(run.diagnosis, null);
  }
});

test("the same handover needs different interventions at each site", async () => {
  for (const [site, action, diagnosis, waiting] of [
    ["north", "scale", "datastore", [40, 80, 120, 160]],
    ["north", "restore", "datastore", [40, 80, 40, 0]],
    ["south", "scale", "application", [40, 80, 60, 40]],
    ["south", "restore", "application", [40, 80, 120, 160]],
  ]) {
    const path = `/api/incident?version=1&site=${site}&tick=4&prediction=application&action=${action}`;
    const run = await (await get(path, 200, "application/json")).json();
    assert.equal(run.diagnosis, diagnosis, path);
    assert.deepEqual(run.frames.map((frame) => frame.waiting), waiting, path);
    let completed = 0;
    for (const frame of run.frames) {
      completed += frame.store.completed;
      assert.equal(completed + frame.waiting, 100 * frame.second, path);
    }
  }
});
