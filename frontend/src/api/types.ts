export const THEME_COLORS: Record<string, string> = {
  economia: '#e0a04a', politica: '#7aa2ff', religiao: '#c98cff',
  tecnologia: '#4cc9f0', ciencia: '#4cc9f0', guerra: '#e05d5d',
  cultura: '#4caf7d', sociedade: '#f08cbd', ambiente: '#8ac926',
};
export const THEME_ORDER = Object.keys(THEME_COLORS);

export function themeColor(t: string) {
  return THEME_COLORS[t] || '#9aa3b2';
}

export function fmtYear(y: number) {
  y = Math.round(y);
  if (y < 0) return `${-y} AEC`;
  if (y === 0) return '1 EC';
  return `${y} EC`;
}