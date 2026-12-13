// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/vue";
import { loadI18n } from "@/core/i18n";
import App from "./App.vue";

const initial = [1, 2].map((second) => ({
  second,
  arrivals: 100,
  capacity: 60,
  completed: 60,
  waiting: second * 40,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("retry recovers the original choice after an unavailable host", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json(initial))
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(
      Response.json([
        ...initial,
        {
          second: 3,
          arrivals: 100,
          capacity: 140,
          completed: 140,
          waiting: 40,
        },
        { second: 4, arrivals: 100, capacity: 140, completed: 140, waiting: 0 },
      ]),
    )
    .mockResolvedValueOnce(Response.json(initial));
  vi.stubGlobal("fetch", request);
  render(App, { global: { plugins: [await loadI18n()] } });
  await screen.findByText("Overloaded");
  await fireEvent.click(screen.getByRole("button", { name: /Add capacity/ }));
  await screen.findByRole("alert");
  await fireEvent.click(screen.getByRole("button", { name: /Retry request/ }));
  await screen.findByRole("heading", { name: "Queue cleared" });
  await fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
  await screen.findByRole("heading", { name: "Set recovery capacity" });
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    "/api/recovery",
    "/api/recovery?capacity=140",
    "/api/recovery?capacity=140",
    "/api/recovery",
  ]);
});

test("failed, empty and successful initial reads are distinct", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new TypeError())
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json(initial)),
  );
  render(App, { global: { plugins: [await loadI18n()] } });
  await screen.findByText(/Cannot reach the local host/);
  expect(screen.queryByText("No samples available")).toBeNull();
  const retry = () =>
    fireEvent.click(screen.getByRole("button", { name: /Retry request/ }));
  await retry();
  await screen.findByText("No samples available");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText("Request failed")).toBeNull();
  await retry();
  await screen.findByText("Overloaded");
});

test("a rejected choice keeps the previous chart and hides server details", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(initial))
      .mockResolvedValueOnce(
        Response.json(
          {
            code: "INVALID_CAPACITY",
            detail: "private diagnostic",
          },
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(Response.json(initial)),
  );
  render(App, { global: { plugins: [await loadI18n()] } });
  await screen.findByText("Overloaded");
  await fireEvent.click(screen.getByRole("button", { name: /Add capacity/ }));
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("The host rejected this capacity");
  expect(alert.textContent).not.toContain("private diagnostic");
  expect(
    screen.getByRole("table", { name: "Queue history" }).textContent,
  ).toContain("80");
  await fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
  await screen.findByRole("heading", { name: "Set recovery capacity" });
});

test("a pending choice blocks a second decision and unmount aborts it", async () => {
  let pending: AbortSignal | undefined;
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json(initial))
    .mockImplementationOnce((_url: string, { signal }: RequestInit) => {
      pending = signal ?? undefined;
      return new Promise<Response>((_, reject) => {
        signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Cancelled", "AbortError")),
          {
            once: true,
          },
        );
      });
    });
  vi.stubGlobal("fetch", request);
  const view = render(App, { global: { plugins: [await loadI18n()] } });
  await screen.findByText("Overloaded");
  const add = screen.getByRole("button", { name: /Add capacity/ });
  const match = screen.getByRole("button", { name: /Match demand/ });
  await Promise.all([fireEvent.click(add), fireEvent.click(match)]);
  expect(request).toHaveBeenCalledTimes(2);
  expect(match.hasAttribute("disabled")).toBe(true);
  expect(pending?.aborted).toBe(false);
  view.unmount();
  expect(pending?.aborted).toBe(true);
});

test.each([
  {
    choice: /Match demand/,
    capacity: 100,
    backlog: [80, 80],
    outcome: "Backlog remains",
  },
  {
    choice: /Add capacity/,
    capacity: 140,
    backlog: [40, 0],
    outcome: "Queue cleared",
  },
])(
  "the history follows the $capacity req/s decision and reset",
  async ({ choice, capacity, backlog, outcome }) => {
    const result = backlog.map((waiting, index) => ({
      second: index + 3,
      arrivals: 100,
      capacity,
      completed: capacity,
      waiting,
    }));
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json(initial))
        .mockResolvedValueOnce(Response.json([...initial, ...result]))
        .mockResolvedValueOnce(Response.json(initial)),
    );
    render(App, { global: { plugins: [await loadI18n()] } });
    const history = () =>
      within(screen.getByRole("table", { name: "Queue history" }))
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell").at(-1)?.textContent);
    await screen.findByText("Overloaded");
    await fireEvent.click(screen.getByRole("button", { name: choice }));
    await screen.findByRole("heading", { name: outcome });
    expect(history()).toEqual(["40", "80", ...backlog.map(String)]);
    const inspect = screen.getByRole("button", { name: /Inspect second 1/ });
    await fireEvent.click(inspect);
    expect(inspect.getAttribute("aria-pressed")).toBe("true");
    const flow = within(
      screen.getByRole("region", { name: "Queue telemetry" }),
    );
    expect(flow.getByText("Reviewing T+00:01")).toBeTruthy();
    expect(flow.getByText("40 waiting")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(outcome);
    expect(fetch).toHaveBeenCalledTimes(2);
    await fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    await screen.findByRole("heading", { name: "Set recovery capacity" });
    await flow.findByText("80 waiting");
    expect(history()).toEqual(["40", "80"]);
  },
);

test.each([
  [503, "The host returned an error."],
  [200, "The simulation returned invalid samples."],
] as const)(
  "translates an unexpected response with status %i",
  async (status, message) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("private details", { status })),
    );
    render(App, { global: { plugins: [await loadI18n()] } });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(message);
    expect(alert.textContent).not.toContain("private details");
  },
);

test("the debrief requires both rates and replays local samples", async () => {
  const response = (capacity: number) =>
    Response.json([
      ...initial,
      ...[3, 4].map((second) => ({
        second,
        capacity,
        completed: capacity,
        arrivals: 100,
        waiting: 80 - (second - 2) * (capacity - 100),
      })),
    ]);
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json(initial))
    .mockResolvedValueOnce(response(140))
    .mockResolvedValueOnce(Response.json(initial))
    .mockResolvedValueOnce(response(140))
    .mockResolvedValueOnce(Response.json(initial))
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(response(100))
    .mockResolvedValueOnce(Response.json(initial))
    .mockResolvedValueOnce(response(140));
  vi.stubGlobal("fetch", request);
  render(App, { global: { plugins: [await loadI18n()] } });
  const press = async (name: RegExp) =>
    fireEvent.click(await screen.findByRole("button", { name }));
  const pair = () =>
    screen.queryByRole("group", { name: "Capacity comparison" });
  await screen.findByText("Overloaded");
  for (let attempt = 0; attempt < 2; attempt++) {
    await press(/Add capacity/);
    await screen.findByText("Queue cleared");
    expect(pair()).toBeNull();
    await press(/Try again/);
  }
  await press(/Match demand/);
  await screen.findByRole("alert");
  expect(pair()).toBeNull();
  await press(/Retry request/);
  await screen.findByText("Both rates tested");
  expect(pair()?.textContent).toContain("100 req/s · 80 waiting");
  expect(pair()?.textContent).toContain("140 req/s · 0 waiting");
  await press(/Try again/);
  await screen.findByText("Overloaded");
  expect(pair()).toBeNull();
  await press(/Add capacity/);
  await screen.findByText("Both rates tested");
  expect(
    screen.getByText(/Both runs received 400 requests/).textContent,
  ).toContain("80 more");
  const flow = within(screen.getByRole("region", { name: "Queue telemetry" }));
  const replay = flow.getByRole("button", { name: "Replay" });
  vi.useFakeTimers();
  try {
    await fireEvent.click(replay);
    expect(flow.getByText("Reviewing T+00:01")).toBeTruthy();
    await vi.advanceTimersByTimeAsync(1000);
    expect(flow.getByText("80 waiting")).toBeTruthy();
    await fireEvent.click(flow.getByRole("button", { name: "Stop" }));
    await vi.advanceTimersByTimeAsync(3000);
    expect(flow.getByText("80 waiting")).toBeTruthy();
    await fireEvent.click(replay);
    await vi.advanceTimersByTimeAsync(3000);
    expect(flow.getByText("0 waiting")).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(9);
  } finally {
    vi.useRealTimers();
  }
});
