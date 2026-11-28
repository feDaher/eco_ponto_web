import type { CollectorPoint } from '@/types/pointCategories';

export type MaterialLevel = 'OK' | 'CRITICAL' | 'FULL';

export type CollectorMaterial = {
  categoryId: string;
  code: string;
  description: string | null;
  stockKg: number;
  capacityKg: number | null;
  occupancyPercent: number | null;
  level: MaterialLevel | null;
  isAccepting: boolean;
};

export type CollectionPointMaterialTotals = {
  stockKg: number;
  capacityKg: number;
  occupancyPercent: number | null;
  criticalCount: number;
};

export type CollectionPointMaterials = {
  categories: CollectorMaterial[];
  totals: CollectionPointMaterialTotals;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? '';
const TIMEOUT_MS = 15000;
const LEVELS: MaterialLevel[] = ['OK', 'CRITICAL', 'FULL'];

export class CollectorMaterialsError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'CollectorMaterialsError';
    this.status = status;
  }
}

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
    const payload: unknown = await response.json().catch(() => null);
    const message =
      response.status === 422
        ? 'O limite informado deve ser válido e não pode ser menor que o estoque atual.'
        : isRecord(payload) &&
            typeof payload.message === 'string' &&
            payload.message.trim()
          ? payload.message
          : response.status === 401
            ? 'Sua sessão expirou. Entre novamente para continuar.'
            : response.status === 403
              ? 'Seu perfil não tem permissão para gerenciar materiais.'
              : 'Não foi possível concluir. Tente novamente.';
    throw new CollectorMaterialsError(message, response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function getCollectionPointMaterials(
  token: string,
  point: CollectorPoint
): Promise<CollectionPointMaterials> {
  const value = await request(
    token,
    `/collection-points/${encodeURIComponent(point.id)}/materials`
  );
  const rawCategories =
    isRecord(value) && Array.isArray(value.categories)
      ? value.categories
      : null;
  const totals = isRecord(value) ? toTotals(value.totals) : null;
  const categories = rawCategories?.flatMap((item) => {
    const category = toMaterial(item, point);
    return category ? [category] : [];
  });

  if (
    !rawCategories ||
    !categories ||
    categories.length !== rawCategories.length ||
    !totals
  ) {
    throw new CollectorMaterialsError(
      'O servidor retornou dados de materiais inválidos.'
    );
  }

  return {
    categories,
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
