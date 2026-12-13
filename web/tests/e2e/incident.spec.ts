import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.route("**/*", async (route) => {
    const origin = new URL(route.request().url()).origin;
    if (origin === baseURL) return route.continue();
    await route.abort();
    expect(origin).toBe(baseURL);
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Incident 02" }).click();
  await expect(
    page.getByRole("heading", { name: "Where is the limit?" }),
  ).toBeVisible();
});

test("inspect the same frame through the map, log and keyboard", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const store = button("Inspect Datastore");
  await store.press("Enter");
  await expect(store).toBeFocused();
  await expect(store).toHaveAttribute("aria-pressed", "true");
  await expect(store).toContainText("80 waiting");
  await expect(button("Run intervention")).toBeDisabled();
  await expect(page.getByText("Intervention at T+00:03")).toHaveCount(0);
  await button("Step").click();
  await expect(store).toContainText("40 waiting");
  await expect(button("T+00:01 · 40 waiting")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("status")).toContainText("00:01");
  await button("Return to decision").click();
  await button("Play").click();
  await button("Pause").click();
  await expect(page.getByRole("status")).toContainText("00:01");
  await button("Playback speed").click();
  await expect(button("Playback speed")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button("Play").click();
  await expect(page.getByRole("status")).toContainText("00:02");
  await page.getByText("Requests routed this second").click();
  await expect(page.getByText("gateway to app-01: 50")).toBeVisible();
  await button("Incident 01").click();
  await expect(
    page.getByRole("heading", { name: "Checkout overload" }),
  ).toBeVisible();
});
test("retry preserves prediction and action and restores selection on reset", async ({
  page,
}) => {
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  await button("South").click();
  await expect(button("Inspect Gateway")).toContainText("80 waiting");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.route("**/api/incident?**", (route) => route.abort(), {
    times: 1,
  });
  await button("Datastore").click();
  await button(/Add a replica/).click();
  await button("Run intervention").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await button("Retry request").click();
  await expect(
    page.getByText("At second four, 40 requests remain."),
  ).toBeVisible();
  expect(requests[0]).toContain("prediction=datastore&action=scale");
  expect(requests[0]).toBe(requests[1]);
  await expect(button("Inspect app-03")).toBeVisible();
  await button("Try again").click();
  await expect(button("Inspect Gateway")).toContainText("80 waiting");
  await expect(button("Run intervention")).toBeDisabled();
});

for (const site of ["North", "South"]) {
  test(`verify both outcomes and transfer the diagnosis from ${site}`, async ({
    page,
  }) => {
    const north = site === "North";
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    if (!north) {
      await button(site).click();
      await expect(button("Inspect Gateway")).toContainText("80 waiting");
    }
    const table = page.getByRole("table", { name: "Your runs at second four" });
    for (const first of [true, false]) {
      await button(first ? "Datastore" : "Application").click();
      await button(
        north === first ? /Restore datastore/ : /Add a replica/,
      ).click();
      await button("Run intervention").click();
      await expect(page.getByText("Limiting tier")).toBeVisible();
      await expect(
        page
          .getByRole("group", { name: "Outcome" })
          .getByRole("definition")
          .first(),
      ).toContainText("Datastore");
      if (first) {
        await expect(table).toHaveCount(0);
        await button("Try again").click();
      }
    }
    await expect(
      table.getByRole("row", { name: /Add a replica/ }),
    ).toContainText(north ? "160" : "40");
    await expect(
      table.getByRole("row", { name: /Restore datastore/ }),
    ).toContainText(north ? "400" : "240");
    await button(north ? "Investigate South" : "Investigate North").click();
    await expect(button("Inspect Gateway")).toContainText(
      north ? "80 waiting" : "0 waiting",
    );
    await expect(table).toHaveCount(0);
  });
}
