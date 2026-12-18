const API = (import.meta as any).env.VITE_API_URL || 'http://localhost:3000';

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('atlas_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...init, headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export type RecordT = {
  id: string;
  title: string;
  type: string;
  summary?: string;
  description?: string;
  region?: string;
  themes: string[];
  editorialStatus: string;
  version: number;
  versionCount: number;
  license?: string;
  rightsStatus: string;
  date: {
    display: string; start: number; end: number;
    precision: string; originalText?: string;
  } | null;
  coords: { lon: number; lat: number } | null;
  sources: Array<{
    type: string; title: string; author?: string;
    institution?: string; year?: number; url?: string;
    license?: string; rightsStatus: string;
  }>;
  media: Array<{
    mediaType: string; url: string; license?: string;
    rightsStatus: string; isReconstruction: boolean;
  }>;
};