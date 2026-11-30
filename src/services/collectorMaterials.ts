import type { CollectorPoint } from '@/types/collector';
import type {
  CollectionPointMaterialTotals,
  CollectionPointMaterials,
  CollectorMaterial,
  MaterialLevel,
} from '@/types/collectorMaterials';

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
const TIMEOUT_MS = 15000;
const LEVELS: MaterialLevel[] = ['OK', 'WARNING', 'CRITICAL', 'FULL'];

export const CAPACITY_MAX_KG = 100_000;

export class CollectorMaterialsError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'CollectorMaterialsError';
    this.status = status;
  }
}

const MESSAGES: Record<number, string> = {
  400: 'Confira os dados: o limite precisa ser maior que zero e de até 100.000 kg.',
  401: 'Sua sessão expirou. Entre novamente para continuar.',
  403: 'Seu perfil não tem permissão para gerenciar os materiais deste ponto.',
  404: 'Ponto ou material não encontrado. Atualize a página.',
  422: 'O limite não pode ser menor que o estoque atual.',
  429: 'Muitas requisições em pouco tempo. Aguarde e tente novamente.',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || isNumber(value);
}

function isMaterialLevel(value: unknown): value is MaterialLevel {
  return LEVELS.some((level) => level === value);
}

function toMaterial(
  value: unknown,
  point: CollectorPoint
): CollectorMaterial | null {
  if (
    !isRecord(value) ||
    typeof value.code !== 'string' ||
    !isNullableNumber(value.capacityKg) ||
    !isNumber(value.stockKg) ||
    !isNullableNumber(value.occupancyPercent) ||
    (value.level !== null && !isMaterialLevel(value.level)) ||
    typeof value.isAccepting !== 'boolean' ||
    (value.description !== null && typeof value.description !== 'string')
  ) {
    return null;
  }

  const link = point.categories.find(
    (category) =>
      category.code === value.code && category.approvalStatus === 'APPROVED'
  );
  if (!link) return null;

  return {
    categoryId: link.categoryId,
    code: value.code,
    label: link.label,
    description: value.description,
    stockKg: value.stockKg,
    capacityKg: value.capacityKg,
    occupancyPercent: value.occupancyPercent,
    level: value.level,
    isAccepting: value.isAccepting,
  };
}

function toTotals(value: unknown): CollectionPointMaterialTotals | null {
  if (
    !isRecord(value) ||
    !isNumber(value.stockKg) ||
    !isNumber(value.capacityKg) ||
    !isNullableNumber(value.occupancyPercent) ||
    !isNumber(value.criticalCount) ||
    !Number.isInteger(value.criticalCount) ||
    value.criticalCount < 0
  ) {
    return null;
  }

  return {
    stockKg: value.stockKg,
    capacityKg: value.capacityKg,
    occupancyPercent: value.occupancyPercent,
    criticalCount: value.criticalCount,
  };
}

async function request(
  token: string,
  path: string,
  method: 'GET' | 'PATCH' = 'GET',
  body?: unknown
): Promise<unknown> {
  if (!API_URL) {
    throw new CollectorMaterialsError(
      'API não configurada (NEXT_PUBLIC_API_URL).'
    );
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new CollectorMaterialsError(
      'Não foi possível conectar ao servidor. Tente novamente.'
    );
  }

  if (!response.ok) {
    throw new CollectorMaterialsError(
      MESSAGES[response.status] ??
        'Não foi possível concluir. Tente novamente.',
      response.status
    );
  }

  if (response.status === 204) return null;
  return response.json().catch(() => null);
}

export async function getCollectionPointMaterials(
  token: string,
  point: CollectorPoint
): Promise<CollectionPointMaterials> {
  const value = await request(
    token,
    `/collection-points/${encodeURIComponent(point.id)}/materials`
  );
  const totals = isRecord(value) ? toTotals(value.totals) : null;

  if (!isRecord(value) || !Array.isArray(value.categories) || !totals) {
    throw new CollectorMaterialsError(
      'O servidor retornou dados de materiais inválidos.'
    );
  }

  return {
    categories: value.categories.flatMap((item) => {
      const material = toMaterial(item, point);
      return material ? [material] : [];
    }),
    totals,
  };
}

export async function updateCollectionPointMaterial(
  token: string,
  pointId: string,
  categoryId: string,
  settings: { capacityKg?: number; isAccepting?: boolean }
): Promise<void> {
  await request(
    token,
    `/collection-points/${encodeURIComponent(pointId)}/materials/${encodeURIComponent(categoryId)}`,
    'PATCH',
    settings
  );
}
