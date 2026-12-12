const DAY_IN_MS = 86_400_000;

/** yyyy-MM-dd, the format the API expects. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Formats for the UI, whose date format is configurable and shown in the input placeholder. */
export function formatDate(date: Date, pattern: string): string {
  const [year = '', month = '', day = ''] = toIsoDate(date).split('-');
  return pattern.replace('yyyy', year).replace('mm', month).replace('dd', day);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_IN_MS);
}

/** The first weekday that is not a holiday, searching forwards then backwards within the period. */
export function findWorkingDay(today: Date, start: Date, end: Date, holidays: Set<string>): Date {
  const isWorkingDay = (date: Date): boolean =>
    ![0, 6].includes(date.getUTCDay()) && !holidays.has(toIsoDate(date));

  for (let date = addDays(today, 1); date <= end; date = addDays(date, 1)) {
    if (isWorkingDay(date)) return date;
  }
  for (let date = today; date >= start; date = addDays(date, -1)) {
    if (isWorkingDay(date)) return date;
  }
  throw new Error('No working day found in the current leave period.');
}
