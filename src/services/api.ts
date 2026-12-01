import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';
import { boundsCenter, distanceKm, isInBounds } from '@/lib/geo';
import { toHours } from '@/lib/moderationAdapter';
import { toMaterials, toWasteTypes } from '@/lib/pointMaterials';
import { daysSince, isOutdated } from '@/lib/points';
import type {
  CollectionPoint,
  OutdatedPoint,
  PointDetails,
  PointFilters,
  Weekday,
} from '@/types/api';

const weekdays = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const;
const hourSchema = z.object({
  weekday: z.enum(weekdays),
  openTime: z.string(),
  closeTime: z.string(),
  isActive: z.boolean(),
});
const coordinate = z
  .union([z.number(), z.string().trim().min(1)])
  .pipe(z.coerce.number());
const pointSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  address: z.string(),
  latitude: coordinate.pipe(z.number().min(-90).max(90)),
  longitude: coordinate.pipe(z.number().min(-180).max(180)),
  status: z.literal('APPROVED'),
  wasteCategories: z.array(z.string()),
  hours: z.array(hourSchema),
  description: z.string().nullish(),
  whatsappContact: z.string().nullish(),
  showWhatsappContact: z.boolean().optional(),
  hoursConfirmedAt: z.iso.datetime().nullish(),
  isOutdated: z.boolean().optional(),
  updatedAt: z.iso.datetime(),
  cooperative: z
    .object({
      cooperativeName: z.string(),
      neighborhood: z.string(),
      postalCode: z.string(),
    })
    .nullish(),
});
type PublicPoint = z.infer<typeof pointSchema>;

function parsePoints(items: unknown[]): PublicPoint[] {
  return items.flatMap((item) => {
    const parsed = pointSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function confirmedAt(point: PublicPoint) {
  return (point.hoursConfirmedAt ?? point.updatedAt).slice(0, 10);
}

export class PointApiError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, schema: z.ZodType<T>) {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (!base)
    throw new PointApiError('API não configurada (NEXT_PUBLIC_API_URL).');
  let response: Response;
  try {
    response = await fetch(base + path, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    unstable_rethrow(error);
    throw new PointApiError(
      'Não foi possível conectar à API de pontos de coleta.'
    );
  }
  if (!response.ok)
    throw new PointApiError(
      'Não foi possível consultar os pontos de coleta.',
      response.status
    );
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!parsed.success)
    throw new PointApiError(
      'Resposta inesperada da API de pontos de coleta.',
      response.status
    );
  return { data: parsed.data, headers: response.headers };
}

function toCard(point: PublicPoint): CollectionPoint {
  return {
    id: point.id,
    slug: point.id,
    name: point.name,
    address: point.address,
    city: point.city,
    neighborhood: point.cooperative?.neighborhood ?? '',
    cep: point.cooperative?.postalCode ?? '',
    lat: point.latitude,
    lng: point.longitude,
    status: 'approved',
    materials: toMaterials(point.wasteCategories),
    hours: toHours(point.hours) || 'Horários não informados',
  };
}

function schedule(hours: PublicPoint['hours']) {
  return hours
    .filter((hour) => hour.isActive)
    .map((hour) => ({
      weekdays: [weekdays.indexOf(hour.weekday) as Weekday],
      opens: hour.openTime,
      closes: hour.closeTime,
    }));
}

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

const CATEGORIES_TTL_MS = 5 * 60_000;
const categorySchema = z.object({
  name: z.string(),
  active: z.boolean().optional(),
});
let activeCodesCache: {
  at: number;
  codes: Promise<Set<string> | null>;
} | null = null;

function getActiveCodes() {
  if (
    activeCodesCache &&
    Date.now() - activeCodesCache.at < CATEGORIES_TTL_MS
  ) {
    return activeCodesCache.codes;
  }
  const codes = request('/waste-categories', z.array(categorySchema))
    .then(
      ({ data }) =>
        new Set(
          data
            .filter((category) => category.active !== false)
            .map((category) => category.name)
        )
    )
    .catch((error: unknown) => {
      activeCodesCache = null;
      unstable_rethrow(error);
      return null;
    });
  activeCodesCache = { at: Date.now(), codes };
  return codes;
}

const EMPTY_LIST = {
  data: [] as PublicPoint[],
  received: 0,
  headers: new Headers(),
};

async function list({ bounds, materials = [], city }: PointFilters) {
  const params = new URLSearchParams({ limit: '500' });
  if (city?.trim()) params.set('city', city.trim());
  if (materials.length) {
    const active = await getActiveCodes();
    const codes = toWasteTypes(materials).filter(
      (code) => !active || active.has(code)
    );
    if (codes.length === 0) return EMPTY_LIST;
    params.set('wasteType', codes.join(','));
  }
  if (bounds) {
    const center = boundsCenter(bounds);
    const radius = Math.max(
      ...[bounds.north, bounds.south].map((lat) =>
        distanceKm(center, { lat, lng: bounds.east })
      )
    );
    params.set('latitude', center.lat.toFixed(7));
    params.set('longitude', center.lng.toFixed(7));
    if (radius <= 100)
      params.set(
        'radius',
        (Math.max(1, Math.ceil(radius * 1000)) / 1000).toFixed(3)
      );
  }
  const { data, headers } = await request(
    '/collection-points?' + params,
    z.array(z.unknown())
  );
  return { data: parsePoints(data), received: data.length, headers };
}

export async function searchPoints(filters: PointFilters = {}) {
  const { data, received, headers } = await list(filters);
  const query = normalize(filters.query?.trim() ?? '');
  const points = data
    .map(toCard)
    .filter(
      (point) =>
        (!filters.bounds || isInBounds(point, filters.bounds)) &&
        (!query ||
          normalize(
            [point.name, point.address, point.neighborhood, point.city].join(
              ' '
            )
          ).includes(query))
    );
  const total = Number(headers.get('X-Total-Count') ?? received);
  return { points, truncated: Number.isFinite(total) && total > received };
}

export async function getPoints(filters: PointFilters = {}) {
  return (await searchPoints(filters)).points;
}

export async function getPointById(id: string): Promise<PointDetails | null> {
  const path = '/collection-points/' + encodeURIComponent(id);
  let point: PublicPoint;
  try {
    point = (await request(path, pointSchema)).data;
  } catch (error) {
    if (error instanceof PointApiError && error.status === 404) return null;
    throw error;
  }
  return {
    ...toCard(point),
    description: point.description ?? '',
    responsible: point.cooperative?.cooperativeName ?? '',
    verification: {
      verified: true,
      lastVerifiedAt: confirmedAt(point),
      updatedAt: confirmedAt(point),
    },
    whatsapp:
      point.showWhatsappContact && point.whatsappContact
        ? { authorized: true, phone: point.whatsappContact.replace(/\D/g, '') }
        : undefined,
    schedule: schedule(point.hours),
    closedOnHolidays: false,
    acceptedItems: [],
    rules: [],
    reviews: [],
  };
}

export async function getOutdatedPoints(
  now = Date.now()
): Promise<OutdatedPoint[]> {
  const { data } = await list({});
  return data.flatMap((point) => {
    const updatedAt = confirmedAt(point);
    return (point.isOutdated ?? isOutdated(updatedAt, now))
      ? [
          {
            ...toCard(point),
            schedule: schedule(point.hours),
            updatedAt,
            days: daysSince(updatedAt, now),
          },
        ]
      : [];
  });
}
