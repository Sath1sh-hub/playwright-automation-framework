import { devices, type Project } from '@playwright/test';
import { environment } from './environment';

const API_SPECS = ['**/api/**/*.spec.ts', '**/*.api.spec.ts'];
// Visual baselines are maintained for Chromium only.
const NON_CHROMIUM_IGNORE = [...API_SPECS, '**/visual/**'];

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
    use: { ...devices['Desktop Firefox'], ...uiUse },
  },
  {
    name: 'webkit',
    testIgnore: NON_CHROMIUM_IGNORE,
    use: { ...devices['Desktop Safari'], ...uiUse },
  },
  {
    // API tests need no browser, so they run once instead of once per browser.
    name: 'api',
    testMatch: API_SPECS,
  },
];
