export function formatYear(year: number): string {
  if (!Number.isFinite(year)) return 'Data desconhecida';
  if (year <= 0) return String(Math.max(1, Math.abs(year))) + ' AEC';
  return String(year) + ' EC';
}
