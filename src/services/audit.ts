import type {
  AuditAction,
  AuditLogItem,
  AuditLogUser,
  AuditLogsQuery,
  AuditLogsResponse,
} from '@/types/audit';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
const TIMEOUT_MS = 10000;
const ACTIONS: AuditAction[] = [
  'ACCESS_DENIED',
  'RESOURCE_CHANGED',
  'AUDIT_LOG_VIEWED',
];

export class AuditApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AuditApiError';
    this.status = status;
  }
}

const MESSAGES: Record<number, string> = {
  400: 'Filtros inválidos. Confira o período e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente para continuar.',
  403: 'Seu perfil não tem permissão para ver a auditoria.',
  429: 'Muitas requisições em pouco tempo. Aguarde e tente novamente.',
};

export type AuditUserOption = {
  id: string;
  name: string;
  email: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value);
}

function toUser(value: unknown): AuditLogUser | null {
  if (
    !isRecord(value) ||
    !isString(value.id) ||
    !isString(value.name) ||
    !isString(value.email) ||
    !isString(value.role)
  ) {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    email: value.email,
    role: value.role,
  };
}

function toItem(value: unknown): AuditLogItem | null {
  if (
    !isRecord(value) ||
    !isString(value.id) ||
    !isString(value.createdAt) ||
    !ACTIONS.some((action) => action === value.action) ||
    !isNullableString(value.method) ||
    !isNullableString(value.route) ||
    !isNullableString(value.resourceId) ||
    (value.statusCode !== null && typeof value.statusCode !== 'number')
  ) {
    return null;
  }
  return {
    id: value.id,
    createdAt: value.createdAt,
    action: value.action as AuditAction,
    method: value.method,
    route: value.route,
    resourceId: value.resourceId,
    statusCode: value.statusCode,
    user: toUser(value.user),
  };
}

async function request(token: string, path: string): Promise<unknown> {
  if (!API_URL) {
    throw new AuditApiError(500, 'API não configurada (NEXT_PUBLIC_API_URL).');
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuditApiError(
      500,
      'Não foi possível conectar ao servidor. Tente novamente.'
    );
  }

  if (!response.ok) {
    throw new AuditApiError(
      response.status,
      MESSAGES[response.status] ??
        'Não foi possível carregar os registros de auditoria.'
    );
  }

  return response.json().catch(() => null);
}

export async function fetchAuditLogs(
  token: string,
  query: AuditLogsQuery
): Promise<AuditLogsResponse> {
  const params = new URLSearchParams();
  params.set('limit', String(query.limit ?? 20));
  if (query.action) params.set('action', query.action);
  if (query.userId) params.set('userId', query.userId);
  if (query.route) params.set('route', query.route);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.cursor) params.set('cursor', query.cursor);

  const body = await request(token, `/admin/audit-logs?${params}`);

  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    !isNullableString(body.nextCursor)
  ) {
    throw new AuditApiError(500, 'Resposta inesperada do servidor.');
  }

  return {
    items: body.items.flatMap((item) => {
      const parsed = toItem(item);
      return parsed ? [parsed] : [];
    }),
    nextCursor: body.nextCursor,
  };
}

export async function fetchAuditUsers(
  token: string
): Promise<AuditUserOption[]> {
  const body = await request(token, '/users');
  if (!Array.isArray(body)) {
    throw new AuditApiError(500, 'Resposta inesperada do servidor.');
  }

  return body.flatMap((item) =>
    isRecord(item) &&
    isString(item.id) &&
    isString(item.name) &&
    isString(item.email)
      ? [{ id: item.id, name: item.name, email: item.email }]
      : []
  );
}
