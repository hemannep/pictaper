import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: { baseURL, acceptDownloads: true, colorScheme: "light", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(process.env.PICTAPER_CHROME ? { launchOptions: { executablePath: process.env.PICTAPER_CHROME } } : {}),
      },
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: {
          firefoxUserPrefs: {
            "browser.download.viewableInternally.enabledTypes": "",
            "browser.download.always_ask_before_handling_new_types": false,
            "browser.helperApps.neverAsk.saveToDisk": "application/octet-stream,image/jpeg,image/png,image/webp",
          },
        },
      },
    },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${port}`,
    url: baseURL,
    env: { SITE_ENV: "production", SITE_URL: "https://pictaper.example", NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false,
  },
});
