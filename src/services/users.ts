import type { ApiManagedUser, ManagedUser, UserRole } from '@/types/user';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
const TIMEOUT_MS = 20000;
const VALID_ROLES: UserRole[] = ['CITIZEN', 'COLLECTOR', 'ADMIN'];

export class UsersApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'UsersApiError';
    this.status = status;
  }
}

const MESSAGES: Record<number, string> = {
  400: 'Não foi possível aplicar: confira os dados. Você não pode bloquear nem mudar o perfil da própria conta.',
  401: 'Sua sessão expirou. Faça login novamente para continuar.',
  403: 'Seu perfil não tem permissão para gerenciar usuários.',
  404: 'Usuário não encontrado. Atualize a lista.',
  429: 'Muitas requisições em pouco tempo. Aguarde alguns instantes e tente novamente.',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiManagedUser(value: unknown): value is ApiManagedUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.role === 'string' &&
    VALID_ROLES.includes(value.role as UserRole) &&
    typeof value.isBlocked === 'boolean'
  );
}

function toManagedUser(raw: ApiManagedUser): ManagedUser {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    role: raw.role,
    isBlocked: raw.isBlocked,
    status: raw.isBlocked ? 'blocked' : 'active',
  };
}

async function requestUsersJson<T>(
  token: string,
  path: string,
  init: RequestInit,
  validate: (value: unknown) => value is T,
  fallbackError: string
): Promise<T> {
  if (!token) {
    throw new UsersApiError(MESSAGES[401], 401);
  }

  if (!API_URL) {
    throw new UsersApiError('API não configurada (NEXT_PUBLIC_API_URL).');
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new UsersApiError(
      'Não foi possível conectar ao servidor. Tente novamente.'
    );
  }

  if (!response.ok) {
    throw new UsersApiError(
      MESSAGES[response.status] ?? fallbackError,
      response.status
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (!validate(body)) {
    throw new UsersApiError('Resposta inesperada do servidor.');
  }

  return body;
}

export async function getManagedUsers(token: string): Promise<ManagedUser[]> {
  const data = await requestUsersJson<ApiManagedUser[]>(
    token,
    '/users',
    { method: 'GET' },
    (value): value is ApiManagedUser[] =>
      Array.isArray(value) && value.every(isApiManagedUser),
    'Não foi possível carregar os usuários. Tente novamente.'
  );

  return data.map(toManagedUser);
}

export async function blockManagedUser(
  token: string,
  userId: string
): Promise<ManagedUser> {
  const data = await requestUsersJson<ApiManagedUser>(
    token,
    `/users/${encodeURIComponent(userId)}/block`,
    { method: 'PATCH' },
    isApiManagedUser,
    'Não foi possível bloquear o usuário. Tente novamente.'
  );

  return toManagedUser(data);
}

export async function unblockManagedUser(
  token: string,
  userId: string
): Promise<ManagedUser> {
  const data = await requestUsersJson<ApiManagedUser>(
    token,
    `/users/${encodeURIComponent(userId)}/unblock`,
    { method: 'PATCH' },
    isApiManagedUser,
    'Não foi possível desbloquear o usuário. Tente novamente.'
  );

  return toManagedUser(data);
}

export async function updateManagedUserRole(
  token: string,
  userId: string,
  role: UserRole
): Promise<ManagedUser> {
  const data = await requestUsersJson<ApiManagedUser>(
    token,
    `/users/${encodeURIComponent(userId)}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
    isApiManagedUser,
    'Não foi possível atualizar o perfil do usuário. Tente novamente.'
  );

  return toManagedUser(data);
}
