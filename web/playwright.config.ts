import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5186";
const phone = { isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: "./tests/e2e",
  retries: 1,
  failOnFlakyTests: true,
  workers: 2,
  use: {
    baseURL,
    trace: "on-first-retry",
    colorScheme: "dark",
    serviceWorkers: "block",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...phone, viewport: { width: 390, height: 844 } } },
    {
      name: "small-phone",
      use: { ...phone, viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: {
    command: "npm start",
    cwd: "..",
    url: baseURL + "/api/recovery",
    reuseExistingServer: false,
    timeout: 120_000,
    gracefulShutdown: { signal: "SIGINT", timeout: 5000 },
  },
});
