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
  // The public demo is slow and shared: keep the load low and the timeouts generous.
  workers: Number(process.env.WORKERS ?? 2),
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: 'disabled' },
  },
  reporter: reporters,
  // In CI, reports would otherwise embed the commit author's email and the diff.
  captureGitInfo: { commit: false, diff: false },
  use: {
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    screenshot: 'on',
    // Traces record passwords and session cookies, and pictures show whatever was on screen. CI
    // never uploads any of them (.github/scripts/sanitize-artifacts.js); keep local ones private.
    trace: 'retain-on-failure',
    video: 'on',
  },
  projects: browserProjects,
});
