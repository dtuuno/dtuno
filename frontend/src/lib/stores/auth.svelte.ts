import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  username: string;
}

const STORAGE_KEY = 'uno-auth';

function loadSession(): AuthSession | null {
  if (!browser) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export const auth = writable<AuthSession | null>(loadSession());

export function setSession(session: AuthSession | null): void {
  auth.set(session);
  if (browser) {
    if (session) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}

export function clearSession(): void {
  setSession(null);
}
