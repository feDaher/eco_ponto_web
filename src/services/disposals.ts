import type {
  Disposal,
  DisposalStatus,
  Paginated,
  ReceivedFilters,
} from '@/types/disposal';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
const TIMEOUT_MS = 10000;
const STATUSES: DisposalStatus[] = ['PENDING', 'CONFIRMED', 'CANCELLED'];

export class DisposalApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'DisposalApiError';
    this.status = status;
  }
}

const MESSAGES: Record<number, string> = {
  400: 'Filtro inválido. Atualize a página e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente para continuar.',
  403: 'Seu perfil não tem permissão para ver estes recebimentos.',
  404: 'Recebimento não encontrado. Atualize a lista.',
  409: 'Este recebimento já foi confirmado ou cancelado. Atualize a lista.',
  429: 'Muitas requisições em pouco tempo. Aguarde e tente novamente.',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function toRef(value: unknown): { id: string; name: string } | null {
  return isRecord(value) && isString(value.id) && isString(value.name)
    ? { id: value.id, name: value.name }
    : null;
}

function toDisposal(value: unknown): Disposal | null {
  if (
    !isRecord(value) ||
    !isString(value.id) ||
    !isNumber(value.weightKg) ||
    !STATUSES.some((status) => status === value.status) ||
    !isString(value.disposedAt)
  ) {
    return null;
  }
  const collectionPoint = toRef(value.collectionPoint);
  const category = toRef(value.category);
  if (!collectionPoint || !category) return null;

  return {
    id: value.id,
    weightKg: value.weightKg,
    status: value.status as DisposalStatus,
    disposedAt: value.disposedAt,
    collectionPoint,
    category,
    citizen: toRef(value.citizen),
  };
}

async function request(
  token: string,
  path: string,
  init: { method?: 'GET' | 'PATCH'; body?: unknown } = {}
): Promise<unknown> {
  if (!API_URL) {
    throw new DisposalApiError('API não configurada (NEXT_PUBLIC_API_URL).');
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new DisposalApiError(
      'Não foi possível conectar ao servidor. Tente novamente.'
    );
  }

  if (!response.ok) {
    throw new DisposalApiError(
      MESSAGES[response.status] ??
        'Não foi possível concluir. Tente novamente.',
      response.status
    );
  }

  return response.json().catch(() => null);
}

export async function listReceivedDisposals(
  token: string,
  filters: ReceivedFilters
): Promise<Paginated<Disposal>> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const body = await request(
    token,
    `/disposals/received${query.size ? `?${query}` : ''}`
  );

  if (
    !isRecord(body) ||
    !Array.isArray(body.items) ||
    !isNumber(body.page) ||
    !isNumber(body.pageSize) ||
    !isNumber(body.total) ||
    !isNumber(body.totalPages)
  ) {
    throw new DisposalApiError('Resposta inesperada do servidor.');
  }

  return {
    items: body.items.flatMap((item) => {
      const disposal = toDisposal(item);
      return disposal ? [disposal] : [];
    }),
    page: body.page,
    pageSize: body.pageSize,
    total: body.total,
    totalPages: body.totalPages,
  };
}

export async function updateDisposalStatus(
  token: string,
  id: string,
  status: Exclude<DisposalStatus, 'PENDING'>
): Promise<void> {
  await request(token, `/disposals/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  });
}
