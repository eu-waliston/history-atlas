export function parseWikidataYear(value: string): number | undefined {
  const match = /^([+-]?[0-9]+)-[0-9]{2}-[0-9]{2}/.exec(value);
  if (!match) return undefined;
  const astronomicalYear = Number(match[1]);
  if (!Number.isSafeInteger(astronomicalYear)) return undefined;
  // Historical year numbering has no year zero.
  return astronomicalYear === 0 ? -1 : astronomicalYear;
}

export function parseHistoricalYearText(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  const iso = /^([+-][0-9]{1,6})-[0-9]{2}-[0-9]{2}/.exec(text);
  if (iso) return Number(iso[1]);
  const year = /([0-9]{1,6})/.exec(text);
  if (!year) return undefined;
  const bce = /(BCE|BC|AEC|B[.]C[.]|A[.]E[.]C[.])/i.test(text);
  const parsed = Number(year[1]);
  return Number.isSafeInteger(parsed) ? (bce ? -parsed : parsed) : undefined;
}

export function formatHistoricalYear(year: number): string {
  if (!Number.isFinite(year)) return 'Data desconhecida';
  if (year === 0) return '1 AEC';
  return year < 0 ? String(Math.abs(year)) + ' AEC' : String(year) + ' EC';
}

export function intervalsOverlap(
  start: number | null | undefined,
  end: number | null | undefined,
  from: number,
  to: number,
): boolean {
  const first = start ?? end;
  const last = end ?? start;
  if (first == null || last == null) return false;
  return Math.min(first, last) <= to && Math.max(first, last) >= from;
}
