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
