import { defineConfig, devices } from '@playwright/test';

/** Safety tests for the framework itself. Kept apart so the application suite stays unchanged. */
export default defineConfig({
  testDir: '.',
  outputDir: '../privacy-results',
  reporter: 'list',
  forbidOnly: Boolean(process.env.CI),
  use: { screenshot: 'on', video: 'on' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
