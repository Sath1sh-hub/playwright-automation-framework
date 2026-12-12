import { defineConfig, type ReporterDescription } from '@playwright/test';
import { browserProjects } from './config/browser.config';
import { environment } from './config/environment';

const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
];
if (environment.isCI) {
  reporters.push(['github']);
}

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/artifacts',
  globalSetup: './scripts/global-setup.ts',
  globalTeardown: './scripts/global-teardown.ts',
  fullyParallel: true,
  forbidOnly: environment.isCI,
  retries: Number(process.env.RETRIES ?? (environment.isCI ? 2 : 0)),
  workers: Number(process.env.WORKERS ?? (environment.isCI ? 2 : 4)),
  timeout: 45_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' },
  },
  reporter: reporters,
  use: {
    testIdAttribute: 'data-test',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: browserProjects,
});
