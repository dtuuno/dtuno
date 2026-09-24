import { get } from 'svelte/store';
import { auth, setSession, type AuthSession } from '$lib/stores/auth.svelte';

const BASE = '/api';

async function request<T>(
  path: string,
  options: (RequestInit & { auth?: boolean }) = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (options.auth) {
    const session = get(auth);
    if (session) {
      headers['Authorization'] = `Bearer ${session.accessToken}`;
    }
  }

  const response = await fetch(`${BASE}${path}`, { ...options, headers });

  if (response.status === 401 && options.auth) {
    // Try a single silent refresh before giving up.
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${refreshed.accessToken}`;
      const retry = await fetch(`${BASE}${path}`, { ...options, headers });
      if (retry.ok) return (await retry.json()) as T;
    }
    clearLocalSession();
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function tryRefresh(): Promise<AuthSession | null> {
  const session = get(auth);
  if (!session) return null;
  try {
    const response = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const next: AuthSession = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      userId: data.id,
      username: data.username,
    };
    setSession(next);
    return next;
  } catch {
    return null;
  }
}

function clearLocalSession(): void {
  setSession(null);
}

export interface AuthResponse {
  id: string;
  username: string;
  accessToken: string;
  refreshToken: string;
}

export const api = {
  register: (username: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  login: (username: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    request<{ ok: boolean }>('/auth/logout', { method: 'POST', auth: true }),

  me: () =>
    request<{ id: string; username: string }>('/auth/me', { method: 'POST', auth: true }),
};
