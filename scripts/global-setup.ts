import { environment } from '../config/environment';
import { clearSavedSessions } from '../src/helpers/AuthHelper';

export default async function globalSetup(): Promise<void> {
  // An interrupted run skips teardown; its sessions may belong to another user or URL.
  await clearSavedSessions();
  console.log(
    `Environment: ${environment.name} | UI: ${environment.baseUrl} | API: ${environment.apiBaseUrl}`,
  );
}
