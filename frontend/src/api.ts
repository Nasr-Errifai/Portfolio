import type { Certificate, Content, ContactMessage, Profile, Project } from './types';
import { fallbackContent } from './data';

export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000';

export async function fetchContent(): Promise<{ content: Content; fromApi: boolean }> {
  try {
    const res = await fetch(`${API_URL}/api/content`);
    if (!res.ok) throw new Error(`API ${res.status}`);
    return { content: (await res.json()) as Content, fromApi: true };
  } catch {
    return { content: fallbackContent, fromApi: false };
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
  sendContact: (body: { name: string; email: string; subject: string; message: string }) =>
    request('/api/contact', { method: 'POST', body: JSON.stringify(body) }),
  createProject: (token: string, body: Omit<Project, 'id'>) =>
    request<Project>('/api/projects', { method: 'POST', body: JSON.stringify(body) }, token),
  updateProject: (token: string, id: number, body: Omit<Project, 'id'>) =>
    request<Project>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token),
  deleteProject: (token: string, id: number) =>
    request(`/api/projects/${id}`, { method: 'DELETE' }, token),
  createCertificate: (token: string, body: Omit<Certificate, 'id'>) =>
    request<Certificate>('/api/certificates', { method: 'POST', body: JSON.stringify(body) }, token),
  updateCertificate: (token: string, id: number, body: Omit<Certificate, 'id'>) =>
    request<Certificate>(`/api/certificates/${id}`, { method: 'PUT', body: JSON.stringify(body) }, token),
  deleteCertificate: (token: string, id: number) =>
    request(`/api/certificates/${id}`, { method: 'DELETE' }, token),
  updateProfile: (token: string, body: Profile) =>
    request<Profile>('/api/profile', { method: 'PUT', body: JSON.stringify(body) }, token),
  listMessages: (token: string) => request<ContactMessage[]>('/api/messages', {}, token),
};
