import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, page, baseURL }) => {
  await context.route("**/*", async (route) => {
    const origin = new URL(route.request().url()).origin;
    if (origin === baseURL) return route.continue();
    await route.abort();
    expect(origin, "The simulation must stay local").toBe(baseURL);
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText(
    "Second 2. 80 requests waiting",
  );
});

test("compare matching demand with draining the backlog", async ({ page }) => {
  const status = page.getByRole("status");
  const rows = page
    .getByRole("table", { name: "Queue history" })
    .getByRole("row");
  await expect(rows).toHaveCount(3);
  await page.getByRole("button", { name: /Match demand/ }).click();
  await expect(status).toHaveText(
    "Second 4. 80 requests waiting. Backlog remains",
  );
  await expect(rows.last().getByRole("cell")).toHaveText([
    "4",
    "100",
    "100",
    "100",
    "80",
  ]);
  await page.getByRole("button", { name: /Try again/ }).click();
  await expect(status).toContainText("Second 2. 80 requests waiting");
  await expect(rows).toHaveCount(3);
  await page.getByRole("button", { name: /Add capacity/ }).click();
  await expect(status).toHaveText(
    "Second 4. 0 requests waiting. Queue cleared",
  );
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(3).getByRole("cell")).toHaveText([
    "3",
    "100",
    "140",
    "140",
    "40",
  ]);
  await expect(rows.last().getByRole("cell")).toHaveText([
    "4",
    "100",
    "140",
    "140",
    "0",
  ]);
});

test("navigate the simulation and guide by keyboard", async ({ page }) => {
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to simulation" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const guide = page.getByRole("button", { name: "Field guide" });
  await guide.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Field guide" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Close guide" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(guide).toBeFocused();
  await page.getByRole("button", { name: /Add capacity/ }).press("Enter");
  await expect(page.getByRole("button", { name: /Try again/ })).toBeFocused();
});

test("keep the last reading and retry the failed decision", async ({
  page,
}) => {
  await page.route("**/api/recovery?capacity=140", (route) => route.abort(), {
    times: 1,
  });
  await page.getByRole("button", { name: /Add capacity/ }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Cannot reach the local host",
  );
  const history = page.getByRole("table", { name: "Queue history" });
  await expect(history.getByRole("row").last().getByRole("cell")).toHaveText([
    "2",
    "100",
    "60",
    "60",
    "80",
  ]);
  await page.getByRole("button", { name: /Retry request/ }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Second 4. 0 requests waiting. Queue cleared",
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("inspect past readings without changing the decision", async ({
  page,
}) => {
  const flow = page.getByRole("region", { name: "Queue telemetry" });
  const first = page.getByRole("button", { name: /Inspect second 1/ });
  await first.press("Enter");
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(flow).toContainText("40 waiting");
  await page.getByRole("button", { name: /Add capacity/ }).click();
  await expect(flow).toContainText("0 waiting");
  await page
    .getByRole("button", { name: /Inspect second 3, Queue draining/ })
    .click();
  await expect(flow).toContainText("Reviewing T+00:03");
  await expect(flow).toContainText("40 waiting");
  await expect(page.getByRole("status")).toContainText("Queue cleared");
  await page.getByRole("button", { name: /Try again/ }).click();
  await expect(flow).toContainText("80 waiting");
  await expect(flow).not.toContainText("Reviewing");
});

for (const first of [/Match demand/, /Add capacity/]) {
  test(`compare both decisions starting with ${first.source}`, async ({
    page,
  }) => {
    const choose = (name: RegExp) => page.getByRole("button", { name }).click();
    const pair = page.getByRole("group", { name: "Capacity comparison" });
    await choose(first);
    await expect(
      page.getByText("Try the other rate to compare both runs."),
    ).toBeVisible();
    await expect(pair).toHaveCount(0);
    await choose(/Try again/);
    await choose(first.test("Match demand") ? /Add capacity/ : /Match demand/);
    await expect(pair).toContainText("100 req/s · 80 waiting");
    await expect(pair).toContainText("140 req/s · 0 waiting");
    await expect(
      page.getByText(/Both runs received 400 requests/),
    ).toBeVisible();
    await choose(/Replay/);
    await expect(page.getByText("Reviewing T+00:01")).toBeVisible();
    await expect(page.getByRole("button", { name: "Replay" })).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Second 4");
    await page.reload();
    await choose(first);
    await expect(
      page.getByText("Try the other rate to compare both runs."),
    ).toBeVisible();
    await expect(pair).toHaveCount(0);
  });
}
