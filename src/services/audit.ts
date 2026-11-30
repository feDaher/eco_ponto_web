import type { AuditLogsQuery, AuditLogsResponse } from '@/types/audit';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';

export class AuditApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AuditApiError';
    this.status = status;
  }
}

export async function fetchAuditLogs(
  token: string,
  query: AuditLogsQuery
): Promise<AuditLogsResponse> {
  if (!API_URL) {
    throw new AuditApiError(500, 'API não configurada.');
  }

  const params = new URLSearchParams();

  params.set('limit', String(query.limit ?? 20));

  if (query.action) params.set('action', query.action);
  if (query.userId) params.set('userId', query.userId);
  if (query.route) params.set('route', query.route);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  if (query.cursor) params.set('cursor', query.cursor);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/admin/audit-logs?${params.toString()}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new AuditApiError(500, 'Não foi possível conectar ao servidor.');
  }
  if (!response.ok) {
    throw new AuditApiError(
      response.status,
      'Não foi possível carregar os registros de auditoria.'
    );
  }

  return (await response.json()) as AuditLogsResponse;
}
export type AuditUserOption = {
  id: string;
  name: string;
  email: string;
  role: string;
  isBlocked: boolean;
};

export async function fetchAuditUsers(
  token: string
): Promise<AuditUserOption[]> {
  if (!API_URL) {
    throw new AuditApiError(500, 'API não configurada.');
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}/users`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new AuditApiError(500, 'Não foi possível conectar ao servidor.');
  }

  if (!response.ok) {
    throw new AuditApiError(
      response.status,
      'Não foi possível carregar os usuários.'
    );
  }

  return (await response.json()) as AuditUserOption[];
}
