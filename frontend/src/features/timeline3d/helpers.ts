import type { RecordT } from '../../api/client';
import { THEME_ORDER } from '../../api/types';

export function themeOrder(events: RecordT[]) {
  const used = new Set<string>();
  events.forEach(e => e.themes?.forEach(t => used.add(t)));
  return THEME_ORDER.filter(t => used.has(t));
}

export function themeColor(t: string) {
  const colors: Record<string, string> = {
    economia: '#e0a04a', politica: '#7aa2ff', religiao: '#c98cff',
    tecnologia: '#4cc9f0', ciencia: '#4cc9f0', guerra: '#e05d5d',
    cultura: '#4caf7d', sociedade: '#f08cbd', ambiente: '#8ac926',
  };
  return colors[t] || '#9aa3b2';
}