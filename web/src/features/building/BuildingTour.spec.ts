// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { afterEach, test, expect, vi } from "vitest";
import { loadI18n } from "@/core/i18n";
import BuildingTour from "./BuildingTour.vue";

const gpu = vi.hoisted(() => ({
  render: vi.fn(),
  dispose: vi.fn(),
  setSize: vi.fn(),
  setPixelRatio: vi.fn(),
}));
vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof import("three")>()),
  WebGLRenderer: class {
    constructor() {
      return gpu;
    }
  },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

test("renders original geometry, switches levels and releases the renderer", async () => {
  const paint = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillText: paint,
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  const result = render(BuildingTour, {
    global: { plugins: [await loadI18n()] },
  });
  expect(paint).toHaveBeenCalledWith("E-204", 384, 82, 720);
  expect(gpu.render).toHaveBeenCalledOnce();
  await fireEvent.click(screen.getByRole("button", { name: "Equipment" }));
  expect(gpu.render).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ position: expect.objectContaining({ y: 9.65 }) }),
  );
  await fireEvent.click(screen.getByRole("button", { name: "Exit tour" }));
  expect(result.emitted()).toHaveProperty("exit");
  result.unmount();
  window.dispatchEvent(new Event("resize"));
  expect(gpu.render).toHaveBeenCalledTimes(2);
  expect(gpu.dispose).toHaveBeenCalledOnce();
});
test("keeps an exit when graphics setup fails", async () => {
  vi.spyOn(gpu, "setPixelRatio").mockImplementationOnce(() => {
    throw Error("GPU");
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillText: vi.fn(),
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  render(BuildingTour, { global: { plugins: [await loadI18n()] } });
  expect((await screen.findByRole("alert")).textContent).toContain("WebGL");
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Exit tour" }),
  );
});
