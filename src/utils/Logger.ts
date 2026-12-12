const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
export type LogLevel = (typeof LEVELS)[number];

export class Logger {
  constructor(private readonly scope: string) {}

  debug(message: string): void {
    this.write('debug', message);
  }

  info(message: string): void {
    this.write('info', message);
  }

  warn(message: string): void {
    this.write('warn', message);
  }

  error(message: string, error?: unknown): void {
    const detail = error instanceof Error ? `: ${error.message}` : '';
    this.write('error', `${message}${detail}`);
  }

  private write(level: LogLevel, message: string): void {
    const configured = LEVELS.indexOf((process.env.LOG_LEVEL ?? 'warn') as LogLevel);
    const threshold = configured === -1 ? LEVELS.indexOf('warn') : configured;
    if (LEVELS.indexOf(level) < threshold) {
      return;
    }
    console[level](`${new Date().toISOString()} ${level.toUpperCase()} [${this.scope}] ${message}`);
  }
}
