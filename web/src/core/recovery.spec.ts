import { afterEach, expect, test, vi } from "vitest";
import { fetchSamples } from "./recovery";

const rows = [1, 2, 3, 4].map((second) => ({
  second,
  arrivals: 100,
  capacity: 100,
  completed: 100,
  waiting: 0,
}));
afterEach(() => vi.unstubAllGlobals());

test("only the two choices add a capacity query", async () => {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    calls.push(url);
    return Response.json(url.includes("?") ? rows : rows.slice(0, 2));
  });
  for (const choice of [undefined, 100, 140, undefined] as const) {
    expect((await fetchSamples(choice)).error).toBeNull();
  }
  expect(calls).toEqual([
    "/api/recovery",
    "/api/recovery?capacity=100",
    "/api/recovery?capacity=140",
    "/api/recovery",
  ]);
});

test("incomplete samples, bad counts, server and network errors are distinguished", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(rows.slice(0, 1)))
      .mockResolvedValueOnce(
        Response.json([rows[0], { ...rows[1], waiting: -1 }]),
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new TypeError()),
  );
  for (const code of ["invalid", "invalid", "server", "offline"]) {
    expect((await fetchSamples()).error).toBe(code);
  }
});
