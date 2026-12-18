import type {
  AnalyticsStats, Certificate, Content, ContactMessage, Health, Profile, Project,
} from './types';
import { fallbackContent } from './data';

// Local dev talks to uvicorn on :8000; in production (Vercel) the FastAPI
// backend runs as a serverless function on the same origin under /api.
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:8000'
    : '');

export async function fetchContent(
  token?: string,
): Promise<{ content: Content; fromApi: boolean }> {
  try {
    const url = token
      ? `${API_URL}/api/content?include_hidden=true`
      : `${API_URL}/api/content`;
    const res = await fetch(url, {
      headers: token ? { 'X-Admin-Token': token } : undefined,
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    return { content: (await res.json()) as Content, fromApi: true };
  } catch {
    return { content: fallbackContent, fromApi: false };
  }
}

/**
 * Record one visit for the analytics dashboard.
 * A random visitor id is kept in localStorage; the backend stores only its
 * SHA-256 hash. Failures are silent: the site works if the API is offline.
 */
let visitTracked = false;

export function trackVisit(): void {
  if (visitTracked) return; // React StrictMode mounts effects twice in dev.
  visitTracked = true;
  try {
    const path = window.location.pathname || '/';
    if (path.startsWith('/admin')) return;
    let visitorId = localStorage.getItem('portfolio-visitor-id');
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem('portfolio-visitor-id', visitorId);
    }
    const body = JSON.stringify({
      visitor_id: visitorId,
      path,
      referrer: document.referrer || '',
    });
    const url = `${API_URL}/api/analytics/visit`;
    // fetch keepalive (not sendBeacon with a JSON blob: that triggers a CORS
    // preflight which beacons cannot complete, so the visit would be lost).
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never break the page.
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Admin-Token': token } : {}),
      ...(options.headers ?? {}),
    },
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`${res.status}: ${detail}`);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<Health>('/api/health'),
  sendContact: (body: { name: string; email: string; subject: string; message: string }) =>
    request('/api/contact', { method: 'POST', body: JSON.stringify(body) }),
  createProject: (token: string, body: Omit<Project, 'id'>) =>
    request<Project>('/api/projects', { method: 'POST', body: JSON.stringify(body) }, token),
  updateProject: (token: string, id: number, body: Omit<Project, 'id'>) =>
    request<Project>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token),
  deleteProject: (token: string, id: number) =>
    request(`/api/projects/${id}`, { method: 'DELETE' }, token),
  reorderProjects: (token: string, ids: number[]) =>
    request<Project[]>('/api/projects/reorder', { method: 'POST', body: JSON.stringify({ ids }) }, token),
  createCertificate: (token: string, body: Omit<Certificate, 'id'>) =>
    request<Certificate>('/api/certificates', { method: 'POST', body: JSON.stringify(body) }, token),
  updateCertificate: (token: string, id: number, body: Omit<Certificate, 'id'>) =>
    request<Certificate>(`/api/certificates/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token),
  deleteCertificate: (token: string, id: number) =>
    request(`/api/certificates/${id}`, { method: 'DELETE' }, token),
  reorderCertificates: (token: string, ids: number[]) =>
    request<Certificate[]>('/api/certificates/reorder', { method: 'POST', body: JSON.stringify({ ids }) }, token),
  updateProfile: (token: string, body: Profile) =>
    request<Profile>('/api/profile', { method: 'PUT', body: JSON.stringify(body) }, token),
  uploadAsset: async (token: string, kind: 'photo' | 'cv', file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_URL}/api/upload/${kind}`, {
      method: 'POST',
      headers: { 'X-Admin-Token': token },
      body: form,
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
    return res.json() as Promise<{ status: string; kind: string; url: string }>;
  },
  uploadCertificateImage: async (token: string, id: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_URL}/api/upload/certificate/${id}`, {
      method: 'POST', headers: { 'X-Admin-Token': token }, body: form,
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
    return res.json() as Promise<{ status: string; url: string }>;
  },
  listMessages: (token: string) => request<ContactMessage[]>('/api/messages', {}, token),
  markMessageRead: (token: string, id: number) =>
    request<ContactMessage>(`/api/messages/${id}/read`, { method: 'PATCH' }, token),
  markMessageUnread: (token: string, id: number) =>
    request<ContactMessage>(`/api/messages/${id}/unread`, { method: 'PATCH' }, token),
  deleteMessage: (token: string, id: number) =>
    request(`/api/messages/${id}`, { method: 'DELETE' }, token),
  analyticsStats: (token: string) =>
    request<AnalyticsStats>('/api/analytics/stats', {}, token),
};
