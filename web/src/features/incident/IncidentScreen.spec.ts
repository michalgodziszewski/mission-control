// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { afterEach, expect, test, vi } from "vitest";
import { loadI18n } from "@/core/i18n";
import {
  readIncident,
  type Site,
  type Tier,
  type Action,
} from "@/core/incident";
import App from "@/App.vue";
import IncidentScreen from "./IncidentScreen.vue";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function fixture(site: Site, action?: Action) {
  const south = site === "south";
  const diagnosis: Tier = south ? "application" : "datastore";
  const frames = Array.from({ length: action ? 4 : 2 }, (_, i) => {
    const scaled = i >= 2 && action === "scale";
    const arrivals = south ? (scaled ? 120 : 60) : 100;
    const capacity = !south && !(action === "restore" && i >= 2) ? 60 : 140;
    const waiting =
      i < 2
        ? 40 * (i + 1)
        : 80 + (100 - Math.min(arrivals, capacity)) * (i - 1);
    const node = (
      id: string,
      received: number,
      slots: number,
      completed: number,
      q = 0,
    ) => ({
      id,
      received,
      capacity: slots,
      completed,
      waiting: q,
      draining: false,
    });
    const replicas = (scaled ? [1, 2, 3] : [1, 2]).map((k) => {
      const work = south
        ? k === 3
          ? 60
          : 30
        : scaled
          ? k === 1
            ? 34
            : 33
          : 50;
      return node("app-0" + k, work, south && k !== 3 ? 30 : 60, work);
    });
    return {
      second: i + 1,
      waiting,
      gateway: node(
        "gateway",
        100,
        replicas.reduce((sum, r) => sum + r.capacity, 0),
        arrivals,
        south ? waiting : 0,
      ),
      replicas,
      store: node(
        "store",
        arrivals,
        capacity,
        south ? arrivals : capacity,
        south ? 0 : waiting,
      ),
      links: replicas.flatMap((r) => [
        { from: "gateway", to: r.id, requests: r.received },
        { from: r.id, to: "store", requests: r.completed },
      ]),
    };
  });
  return {
    version: 1,
    site,
    seed: 71,
    frames,
    diagnosis: action ? diagnosis : null,
  };
}
const button = (name: string) => screen.getByRole("button", { name });
const click = async (name: string) => fireEvent.click(button(name));
async function start() {
  render(IncidentScreen, { global: { plugins: [await loadI18n()] } });
  await screen.findByText("Where is the limit?");
}
test("switch incident, inspect a node and control the local timeline", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json(fixture("north")))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal("fetch", fetcher);
  render(App, { global: { plugins: [await loadI18n()] } });
  await click("Incident 02");
  await screen.findByText("Where is the limit?");
  await click("Inspect Datastore");
  expect(button("Inspect Datastore").getAttribute("aria-pressed")).toBe("true");
  await click("Inspect app-01");
  await click("Step");
  await click("Return to decision");
  await click("T+00:01 · 40 waiting");
  expect(screen.getByRole("status").textContent).toContain("00:01");
  vi.useFakeTimers();
  await click("Play");
  await click("Playback speed");
  await vi.advanceTimersByTimeAsync(500);
  expect(screen.getByRole("status").textContent).toContain("00:02");
  await click("Play");
  await click("Pause");
  await vi.advanceTimersByTimeAsync(2000);
  expect(screen.getByRole("status").textContent).toContain("00:01");
  vi.useRealTimers();
  expect(fetcher).toHaveBeenCalledTimes(2);
  await click("Incident 01");
  await screen.findByText("Checkout overload");
});
test("retry keeps the submitted diagnosis and action, reset keeps site", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json(fixture("north")))
    .mockResolvedValueOnce(Response.json(fixture("south")))
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(Response.json(fixture("south", "scale")))
    .mockResolvedValueOnce(Response.json(fixture("south")));
  vi.stubGlobal("fetch", request);
  await start();
  await click("South");
  await screen.findByText("Where is the limit?");
  await click("Application");
  await fireEvent.click(screen.getByText("Add a replica"));
  await click("Run intervention");
  await screen.findByRole("alert");
  await click("Retry request");
  await screen.findByText("Intervention at T+00:03");
  expect(request.mock.calls[2]?.[0]).toBe(request.mock.calls[3]?.[0]);
  expect(request.mock.calls[2]?.[0]).toContain(
    "prediction=application&action=scale",
  );
  await click("Step");
  await screen.findByText("At second four, 40 requests remain.");
  await click("Try again");
  await screen.findByText("Where is the limit?");
  expect(button("South").getAttribute("aria-pressed")).toBe("true");
});
test("reject errors, wrong site, leaked diagnosis and inconsistent counts", async () => {
  const bad = fixture("north");
  for (const frame of bad.frames) frame.waiting = 999;
  for (const body of [
    new Response("", { status: 400 }),
    Response.json({}),
    Response.json(fixture("south")),
    Response.json(bad),
    Response.json({ ...fixture("north"), diagnosis: "datastore" }),
  ]) {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(body));
    expect(
      await readIncident("north", undefined, new AbortController().signal),
    ).toBeNull();
  }
});
test("unmount cancels an outstanding request", async () => {
  let signal: AbortSignal | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, options: RequestInit) => {
      signal = options.signal ?? undefined;
      return new Promise<Response>(() => {});
    }),
  );
  const view = render(IncidentScreen, {
    global: { plugins: [await loadI18n()] },
  });
  view.unmount();
  expect(signal?.aborted).toBe(true);
});

test.each(["north", "south"] as const)(
  "only completed alternatives unlock the comparison at %s",
  async (site) => {
    const next = site === "north" ? "south" : "north";
    const request = vi
      .fn()
      .mockResolvedValueOnce(Response.json(fixture("north")));
    if (site === "south")
      request.mockResolvedValueOnce(Response.json(fixture(site)));
    for (const action of ["scale", "scale", "restore"] as const) {
      request.mockResolvedValueOnce(Response.json(fixture(site, action)));
      if (action === "scale")
        request.mockResolvedValueOnce(Response.json(fixture(site)));
    }
    request.mockResolvedValueOnce(Response.json(fixture(next)));
    vi.stubGlobal("fetch", request);
    await start();
    if (site === "south") {
      await click("South");
      await screen.findByText("Where is the limit?");
    }
    for (const action of ["scale", "scale", "restore"] as const) {
      await click(action === "scale" ? "Application" : "Datastore");
      await fireEvent.click(
        screen.getByText(
          action === "scale" ? "Add a replica" : "Restore datastore",
        ),
      );
      await click("Run intervention");
      await screen.findByText("Intervention at T+00:03");
      await click("Step");
      expect(
        screen.getByText("First prediction").nextElementSibling?.textContent,
      ).toBe("Application");
      if (action === "scale") {
        expect(screen.queryByRole("table")).toBeNull();
        await click("Try again");
        await screen.findByText("Where is the limit?");
      }
    }
    const comparison = screen.getByRole("table", {
      name: "Your runs at second four",
    });
    expect(comparison.textContent).toContain(site === "north" ? "400" : "360");
    expect(comparison.textContent).toContain("240");
    await click(site === "north" ? "Investigate South" : "Investigate North");
    await screen.findByText("Where is the limit?");
    expect(screen.queryByRole("table")).toBeNull();
  },
);
