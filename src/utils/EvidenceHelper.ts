import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, type Page, type TestInfo } from '@playwright/test';
import { ROOT_DIR } from '../../config/environment';
import { DEMO_CREDENTIALS } from './recordingPrivacy';

export const EVIDENCE_DIR = path.join(ROOT_DIR, 'test-results', 'evidence');

/**
 * Blanked in evidence screenshots: the signed-in person's name and photo, and dashboard widgets
 * showing other people's posts. This is tidiness, not proof that a picture is safe to publish.
 */
const PRIVATE_AREAS = [
  DEMO_CREDENTIALS,
  '.oxd-userdropdown',
  '.orangehrm-dashboard-widget-body',
];

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/** Screenshots taken at the points where a test has just validated something. */
export class EvidenceHelper {
  private step = 0;

  constructor(private readonly testInfo: TestInfo) {}

  /**
   * Call after the assertion, so the validated state is on screen. Files are saved as
   * test-results/evidence/<project>/<spec>-<test>/NN-<name>.png and attached to the test.
   */
  async capture(page: Page, name: string): Promise<void> {
    const { project, file, titlePath, retry } = this.testInfo;
    const test = slug([path.basename(file, '.spec.ts'), ...titlePath.slice(1)].join(' '));
    const folder = path.join(EVIDENCE_DIR, project.name, retry ? `${test}-retry${retry}` : test);
    const label = `${String(++this.step).padStart(2, '0')}-${slug(name)}`;

    await expect(page.locator('.oxd-loading-spinner')).toHaveCount(0);
    // Fails the test rather than save a picture of the demo's password.
    await expect(page.locator(`${DEMO_CREDENTIALS}:visible`)).toHaveCount(0);
    const image = await page.screenshot({
      animations: 'disabled',
      // Neutral grey: these pictures can be shown in the public gallery.
      maskColor: '#d0d5dd',
      mask: PRIVATE_AREAS.map((selector) => page.locator(selector)),
    });
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, `${label}.png`), image);
    await this.testInfo.attach(label, { body: image, contentType: 'image/png' });
  }
}
