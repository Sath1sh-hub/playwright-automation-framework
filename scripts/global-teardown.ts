import { clearSavedSessions } from '../src/helpers/AuthHelper';

/** Removes saved sessions so authenticated state never lingers between runs. */
export default async function globalTeardown(): Promise<void> {
  await clearSavedSessions();
}
