// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/vue";
import { expect, test, vi } from "vitest";

test("startup loads the incident title and connects the field guide controls", async () => {
  const root = document.createElement("div");
  root.id = "app";
  document.body.append(root);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([])));
  try {
    await import("./main");
    expect(document.title).toBe("Checkout overload · Mission Control");
    // jsdom lacks the native dialog methods. Playwright exercises the browser behavior.
    const dialog = root.querySelector("dialog");
    if (!dialog) throw new Error("Missing field guide");
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    await fireEvent.click(screen.getByRole("button", { name: "Field guide" }));
    await screen.findByRole("dialog", { name: "Field guide" });
    await fireEvent.click(screen.getByRole("button", { name: "Close guide" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    root.remove();
  }
});
