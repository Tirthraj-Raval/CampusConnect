export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5000';

/** Keep authentication on every dashboard request, including downloads. */
export type ApiResponse<T> = Omit<Response, 'json'> & { json(): Promise<T> };

export function apiFetch(input: string, init?: RequestInit): Promise<Response>;
export function apiFetch<T>(input: string, init?: RequestInit): Promise<ApiResponse<T>>;
export function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const url = input.startsWith('/') ? `${API_BASE}${input}` : input;
  return fetch(url, { ...init, credentials: 'include' });
}

export async function apiJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(input, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
}
