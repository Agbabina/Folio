import type { AuthResponse, LoginInput, RegisterInput } from './authTypes';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

async function readError(response: Response): Promise<string> {
  const body = await response.json().catch(() => null) as
    | { message?: string; title?: string; errors?: Record<string, string[]> }
    | null;
  if (body?.message) return body.message;
  if (body?.title) return body.title;
  const firstError = body?.errors && Object.values(body.errors).flat()[0];
  return firstError ?? `Request failed (${response.status}). Please try again.`;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(await readError(response));
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const authApi = {
  login(input: LoginInput) {
    return post<AuthResponse>('login', { ...input, deviceName: input.deviceName ?? 'Folio Web' });
  },
  register(input: RegisterInput) {
    return post<AuthResponse>('register', input);
  },
  refresh(refreshToken: string) {
    return post<AuthResponse>('refresh', { refreshToken });
  },
  logout(refreshToken: string) {
    return post<void>('logout', { refreshToken });
  }
};
