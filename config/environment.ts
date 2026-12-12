import path from 'node:path';
import dotenv from 'dotenv';
import type { Credentials } from '../src/types/user.types';

export const ROOT_DIR = path.resolve(__dirname, '..');

const ENVIRONMENT_NAMES = ['qa', 'staging', 'production'] as const;
export type EnvironmentName = (typeof ENVIRONMENT_NAMES)[number];

/**
 * OrangeHRM publishes one demo deployment, so every environment defaults to it.
 * Point them elsewhere with <ENV>_BASE_URL (for example STAGING_BASE_URL).
 */
const DEFAULT_BASE_URL = 'https://opensource-demo.orangehrmlive.com/web/index.php/';

const sharedEnvFile = path.join(ROOT_DIR, '.env');
const name = resolveEnvironmentName();

// The first value found wins: shell/CI variables, then .env.<environment>, then .env.
dotenv.config({ path: [path.join(ROOT_DIR, `.env.${name}`), sharedEnvFile], quiet: true });

function resolveEnvironmentName(): EnvironmentName {
  // Peek at .env without applying it, so .env.<environment> can still override it.
  const peeked = dotenv.config({ path: sharedEnvFile, quiet: true, processEnv: {} }).parsed;
  const value = (process.env.TEST_ENV || peeked?.TEST_ENV || 'qa').toLowerCase();
  const match = ENVIRONMENT_NAMES.find((candidate) => candidate === value);
  if (!match) {
    throw new Error(`Unknown TEST_ENV "${value}". Use one of: ${ENVIRONMENT_NAMES.join(', ')}.`);
  }
  return match;
}

/** Reads <ENV>_<KEY> first, then <KEY>. Empty strings count as unset. */
function read(key: string): string | undefined {
  return process.env[`${name.toUpperCase()}_${key}`] || process.env[key] || undefined;
}

function required(key: string): string {
  const value = read(key);
  if (!value) {
    throw new Error(
      `Missing environment variable ${key}. Copy .env.example to .env or set it in your shell/CI.`,
    );
  }
  return value;
}

function withTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

const baseUrl = withTrailingSlash(read('BASE_URL') ?? DEFAULT_BASE_URL);

export const environment = {
  name,
  baseUrl,
  /** The REST API the OrangeHRM web client itself uses; it authenticates by session cookie. */
  apiBaseUrl: `${baseUrl}api/v2/`,
  isCI: Boolean(process.env.CI),
  // A getter keeps credentials lazy, so signed-out tests run without them.
  get adminCredentials(): Credentials {
    return { username: required('ORANGEHRM_USERNAME'), password: required('ORANGEHRM_PASSWORD') };
  },
};
