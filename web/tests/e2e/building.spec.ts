import { test, expect } from "@playwright/test";

test("office assets load on demand and four views share one canvas", async ({
  page,
  baseURL,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await expect(button("Office")).toBeVisible();
  expect(requests.some((url) => url.includes("BuildingTour"))).toBe(false);
  await button("Office").click();
  const canvas = page.locator("canvas");
  for (const name of ["Plaza", "Reception", "Operations", "Equipment"]) {
    await button(name).click();
    await expect(button(name)).toHaveAttribute("aria-pressed", "true");
    await expect(canvas).toHaveCount(1);
  }
  expect(requests.some((url) => url.includes("BuildingTour"))).toBe(true);
  expect(
    requests.filter(
      (url) => url.startsWith("http") && !url.startsWith(baseURL!),
    ),
  ).toEqual([]);
  await button("Exit tour").click();
  await expect(canvas).toHaveCount(0);
  await expect(button("Incident 02")).toBeVisible();
});

test("walk to the door, open it and pause", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Desktop movement controls");
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Office").click();
  await expect(button("Pause")).toBeVisible();
  await page.keyboard.down("w");
  await expect(button("E · Open door")).toBeVisible({ timeout: 18000 });
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect(button("E · Close door")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Resume")).toBeVisible();
  await page.getByRole("slider").fill("7");
  await button("Resume").click();
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(480, 350);
  await page.mouse.up();
  await button("Exit tour").click();
  await expect(button("Office")).toBeVisible();
});
