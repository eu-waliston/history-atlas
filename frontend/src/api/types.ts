export const THEME_COLORS: Record<string, string> = {
  economia: '#e0a04a', politica: '#7aa2ff', religiao: '#c98cff',
  tecnologia: '#4cc9f0', ciencia: '#4cc9f0', guerra: '#e05d5d',
  cultura: '#4caf7d', sociedade: '#f08cbd', ambiente: '#8ac926',
};
export const THEME_ORDER = Object.keys(THEME_COLORS);
export function themeColor(theme: string) { return THEME_COLORS[theme] || '#9aa3b2'; }
export function fmtYear(year: number) {
  year = Math.round(year);
  if (year <= 0) return String(Math.max(1, Math.abs(year))) + ' AEC';
  return String(year) + ' EC';
}
