import { devices, type Project } from '@playwright/test';
import { environment } from './environment';

const API_SPECS = ['**/api/**/*.spec.ts', '**/*.api.spec.ts'];
// Visual baselines are maintained for Chromium only.
const NON_CHROMIUM_IGNORE = [...API_SPECS, '**/visual/**'];
// Record-changing workflows run once (Chromium) to limit churn on the shared demo.
const NON_CHROMIUM_EXCLUDE = process.env.ALL_BROWSERS ? undefined : /@mutating/;

const uiUse = { baseURL: environment.baseUrl };

export const browserProjects: Project[] = [
  {
    name: 'chromium',
    testIgnore: API_SPECS,
    use: { ...devices['Desktop Chrome'], ...uiUse },
  },
  {
    name: 'firefox',
    testIgnore: NON_CHROMIUM_IGNORE,
    grepInvert: NON_CHROMIUM_EXCLUDE,
    use: { ...devices['Desktop Firefox'], ...uiUse },
  },
  {
    name: 'webkit',
    testIgnore: NON_CHROMIUM_IGNORE,
    grepInvert: NON_CHROMIUM_EXCLUDE,
    use: { ...devices['Desktop Safari'], ...uiUse },
  },
  {
    // Runs once. A browser is only started to sign in when a test needs a session.
    name: 'api',
    testMatch: API_SPECS,
    use: uiUse,
  },
];
