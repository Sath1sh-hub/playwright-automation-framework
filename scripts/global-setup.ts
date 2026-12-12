import { rm } from 'node:fs/promises';
import { environment } from '../config/environment';
import { clearSavedSessions } from '../src/helpers/AuthHelper';
import { EVIDENCE_DIR } from '../src/utils/EvidenceHelper';

export default async function globalSetup(): Promise<void> {
  // An interrupted run skips teardown; its sessions may belong to another user or URL.
  await clearSavedSessions();
  // Playwright empties its own output folder, but not this one.
  await rm(EVIDENCE_DIR, { recursive: true, force: true });
  console.log(
    `Environment: ${environment.name} | UI: ${environment.baseUrl} | API: ${environment.apiBaseUrl}`,
  );
}
