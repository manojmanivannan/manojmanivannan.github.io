import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.PORT) || 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
   testDir: "./tests",
   fullyParallel: true,
   forbidOnly: Boolean(process.env.CI),
   retries: process.env.CI ? 2 : 0,
   reporter: "list",
   use: {
      baseURL: BASE_URL,
      trace: "on-first-retry",
   },
   projects: [
      {
         name: "chromium",
         use: { browserName: "chromium" },
      },
   ],
   webServer: {
      command: `python3 -m http.server ${PORT} --bind 127.0.0.1`,
      url: BASE_URL,
      reuseExistingServer: !process.env.CI && !process.env.PORT,
   },
});
