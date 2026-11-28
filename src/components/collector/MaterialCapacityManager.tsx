'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Settings2 } from 'lucide-react';
import { CapacitySummary } from '@/components/collector/CapacitySummary';
import { MaterialItem } from '@/components/collector/MaterialItem';
import { SectionCard } from '@/components/point/SectionCard';
import { Button, buttonVariants } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useCollectorPoint } from '@/context/CollectorPointContext';
import { COLLECTOR_SECTIONS, ROUTES } from '@/lib/routes';
import {
  CollectorMaterialsError,
  getCollectionPointMaterials,
  updateCollectionPointMaterial,
  type CollectionPointMaterials,
  type CollectorMaterial,
} from '@/services/collectorMaterials';
import {
  PointCategoryApiError,
  listMyPoints,
  listWasteCategories,
} from '@/services/pointCategories';
import type {
  CollectorPoint,
  WasteCategoryOption,
} from '@/types/pointCategories';
import { cn } from '@/lib/utils';

type Feedback = { tone: 'success' | 'error'; text: string };

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function MaterialCapacityManager() {
  const { token, logout } = useAuth();
  const { selectedPointId: pointId, setSelectedPointId: setPointId } =
    useCollectorPoint();
  const [points, setPoints] = useState<CollectorPoint[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<WasteCategoryOption[]>(
    []
  );
  const [data, setData] = useState<CollectionPointMaterials | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleError = useCallback(
    (cause: unknown) => {
      if (
        (cause instanceof CollectorMaterialsError ||
          cause instanceof PointCategoryApiError) &&
        cause.status === 401
      ) {
        logout();
      }
      if (
        cause instanceof CollectorMaterialsError ||
        cause instanceof PointCategoryApiError
      ) {
        return cause.message;
      }
      return 'Não foi possível concluir. Tente novamente.';
    },
    [logout]
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    Promise.all([listMyPoints(token), listWasteCategories()])
      .then(([mine, categories]) => {
        if (!active) return;
        setPoints(mine);
        setCategoryOptions(categories);
        setPointId((current) =>
          mine.some((point) => point.id === current)
            ? current
            : (mine[0]?.id ?? null)
        );
        if (mine.length === 0) {
          setData(null);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(handleError(cause));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token, handleError, reloadKey, setPointId]);

  useEffect(() => {
    const point = points.find((item) => item.id === pointId);
    if (!token || !point) return;
    let active = true;

    getCollectionPointMaterials(token, point)
      .then((result) => {
        if (active) {
          setData(result);
          setLoadError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(handleError(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, points, pointId, handleError, reloadKey]);

  const materials = data?.categories ?? [];
  const term = normalize(query.trim());
  const labelByCode = new Map(
    categoryOptions.map((option) => [option.code, option.label])
  );
  const labelOf = (code: string) => labelByCode.get(code) ?? code;
  const visible = materials.filter((material) =>
    normalize(`${labelOf(material.code)} ${material.code}`).includes(term)
  );
  const criticalCount = data?.totals.criticalCount ?? 0;

  function reload() {
    setLoading(true);
    setLoadError(null);
    setData(null);
    setReloadKey((key) => key + 1);
  }

  async function toggleReceiving(material: CollectorMaterial) {
    const point = points.find((item) => item.id === pointId);
    if (!token || !point) return;
    setBusyId(material.categoryId);
    setFeedback(null);
    try {
      await updateCollectionPointMaterial(
        token,
        point.id,
        material.categoryId,
        {
          isAccepting: !material.isAccepting,
        }
      );
      setData(await getCollectionPointMaterials(token, point));
      setFeedback({
        tone: 'success',
        text: `${labelOf(material.code)}: recepção ${material.isAccepting ? 'pausada' : 'reaberta'}.`,
      });
    } catch (cause) {
      setFeedback({ tone: 'error', text: handleError(cause) });
    } finally {
      setBusyId(null);
    }
  }

  async function changeLimit(
    material: CollectorMaterial,
    capacityKg: number
  ): Promise<boolean> {
    const point = points.find((item) => item.id === pointId);
    if (!token || !point) return false;
    setBusyId(material.categoryId);
    setFeedback(null);
    try {
      await updateCollectionPointMaterial(
        token,
        point.id,
        material.categoryId,
        {
          capacityKg,
        }
      );
      setData(await getCollectionPointMaterials(token, point));
      setFeedback({
        tone: 'success',
        text: `${labelOf(material.code)}: limite alterado para ${capacityKg.toLocaleString('pt-BR')} kg.`,
      });
      return true;
    } catch (cause) {
      setFeedback({ tone: 'error', text: handleError(cause) });
      return false;
    } finally {
      setBusyId(null);
    }
  }

  const totals = data?.totals;

  return (
    <div className="space-y-6">
      {totals && (
        <CapacitySummary
          percent={totals.occupancyPercent}
          storedKg={totals.stockKg}
          capacityKg={totals.capacityKg}
          criticalCount={criticalCount}
        />
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            id="material-list"
            title="Gestão de resíduos e baias"
            description="Controle o estoque físico, o limite de cada baia e se o material aparece como aceito no app público."
          >
            <div className="space-y-4">
              {points.length > 1 && (
                <label className="grid gap-1 text-sm font-medium text-slate-700 sm:w-64">
                  Ponto de coleta
                  <select
                    value={pointId ?? ''}
                    onChange={(event) => {
                      setPointId(event.target.value);
                      setLoading(true);
                      setData(null);
                      setLoadError(null);
                      setFeedback(null);
                    }}
                    className="rounded-lg border border-slate-300 bg-card px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    {points.map((point) => (
                      <option key={point.id} value={point.id}>
                        {point.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {data && (
                <label className="relative block sm:w-64">
                  <span className="sr-only">Filtrar resíduo</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filtrar resíduo"
                    className="w-full rounded-full border border-slate-200 bg-card py-2 pr-3 pl-9 text-sm text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  />
                </label>
              )}

              {feedback && (
                <p
                  role={feedback.tone === 'error' ? 'alert' : 'status'}
                  className={cn(
                    'rounded-xl px-4 py-3 text-sm font-medium',
                    feedback.tone === 'error'
                      ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                      : 'bg-brand-light text-brand-dark'
                  )}
                >
                  {feedback.text}
                </p>
              )}

              {loading ? (
                <p
                  className="py-6 text-center text-sm text-slate-500"
                  aria-busy="true"
                >
                  Carregando materiais e estoque…
                </p>
              ) : loadError ? (
                <div
                  role="alert"
                  className="space-y-3 py-4 text-sm text-red-700 dark:text-red-300"
                >
                  <p>{loadError}</p>
                  <Button variant="outline" onClick={reload}>
                    Tentar novamente
                  </Button>
                </div>
              ) : points.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Você ainda não tem um ponto de coleta cadastrado.
                </p>
              ) : (
                <ul className="space-y-3">
                  {visible.map((material) => (
                    <MaterialItem
                      key={material.categoryId}
                      material={material}
                      name={labelOf(material.code)}
                      onToggle={toggleReceiving}
                      onLimitChange={changeLimit}
                      busy={busyId === material.categoryId}
                    />
                  ))}

                  {visible.length === 0 && (
                    <li className="py-6 text-center text-sm text-slate-500">
                      Nenhum resíduo encontrado.
                    </li>
                  )}
                </ul>
              )}
            </div>
          </SectionCard>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-card p-5">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-light text-brand">
            <Settings2 aria-hidden="true" className="size-5" />
          </span>

          <h2 className="mt-4 font-semibold text-slate-900">
            Alterar portfólio de coleta
          </h2>

          <p className="mt-1 text-sm text-slate-600">
            Para incluir ou remover tipos de material, solicite a alteração das
            categorias aceitas pelo seu ponto.
          </p>

          <Link
            href={`${ROUTES.collector}#${COLLECTOR_SECTIONS.categories}`}
            className={cn(buttonVariants({ size: 'lg' }), 'mt-4 w-full')}
          >
            Alterar categorias aceitas
          </Link>
        </aside>
      </div>
    </div>
  );
}
