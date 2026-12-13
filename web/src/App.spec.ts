// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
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
