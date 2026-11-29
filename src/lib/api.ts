import { getSessionSnapshot } from '@/lib/session';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

function getToken() {
  return getSessionSnapshot()?.token ?? null;
}

type Params = Record<string, string | number | undefined | null>;

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { params?: Params } = {}
): Promise<T> {
  const { params, ...rest } = init;
  const qs = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const url = `${BASE}${path}${qs.size ? `?${qs}` : ''}`;
  const token = getToken();

  const res = await fetch(url, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...rest.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.message ?? 'Erro na requisição');
  }
  return res.status === 204 ? (undefined as T) : res.json();
}
