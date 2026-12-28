const API = (import.meta as any).env.VITE_API_URL ?? '';

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('atlas_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API}${path}`, { ...init, headers });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(detail || `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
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
    display: string;
    start: number;
    end: number;
    precision: string;
    originalText?: string;
  } | null;
  coords: { lon: number; lat: number } | null;
  sources: Array<{
    type: string; title: string; author?: string;
    institution?: string; year?: number; url?: string;
    license?: string; rightsStatus: string;
    claimText?: string; locator?: string;
  }>;
  media: Array<{
    mediaType: string; url: string; license?: string;
    rightsStatus: string; isReconstruction: boolean;
  }>;
};
