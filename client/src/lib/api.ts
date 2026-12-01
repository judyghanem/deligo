import type { ApiFailure, ApiResult } from '@deligo/shared';

/** Thrown for every non-OK response; carries the friendly server message. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public failure: ApiFailure,
  ) {
    super(failure.message);
  }
  get fields() {
    return this.failure.fields ?? {};
  }
}

const NETWORK_FAILURE: ApiFailure = {
  ok: false,
  title: 'Cannot reach DeliGo',
  message: 'We could not connect to the server.',
  fix: 'Check that the API is running and your connection is on, then try again.',
};

async function request<T>(method: string, url: string, body?: unknown): Promise<{ data: T; message?: string }> {
  let res: Response;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, NETWORK_FAILURE);
  }
  let json: ApiResult<T>;
  try {
    json = (await res.json()) as ApiResult<T>;
  } catch {
    throw new ApiError(res.status, { ...NETWORK_FAILURE, title: 'Unexpected response', message: 'The server sent something we could not read.' });
  }
  if (!res.ok || !json.ok) throw new ApiError(res.status, json as ApiFailure);
  return { data: json.data, message: json.message };
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url).then((r) => r.data),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  patch: <T>(url: string, body?: unknown) => request<T>('PATCH', url, body ?? {}),
  del: <T>(url: string) => request<T>('DELETE', url),
};

export const money = (v: number | string | null | undefined) =>
  `EGP ${Number(v ?? 0).toLocaleString('en-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
