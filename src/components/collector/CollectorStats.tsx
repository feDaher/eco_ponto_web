'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Gauge,
  MapPinCheck,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/context/AuthContext';
import { useCollectorPoint } from '@/context/CollectorPointContext';
import {
  CollectorMaterialsError,
  getCollectionPointMaterials,
  type CollectionPointMaterialTotals,
} from '@/services/collectorMaterials';
import { ReportApiError, getSummary } from '@/services/reports';
import {
  PointCategoryApiError,
  listMyPoints,
} from '@/services/pointCategories';
import type { CollectorPoint } from '@/types/pointCategories';
import type { ReportFiltersState } from '@/types/reports';

const kg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

type CapacityState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty' }
  | { status: 'ready'; totals: CollectionPointMaterialTotals };

type MonthlyState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      weightKg: number;
      variationPercent: number | null;
    };

type PointState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty' }
  | { status: 'ready'; point: CollectorPoint };

function currentMonthFilters(now = new Date()): ReportFiltersState {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const year = now.getFullYear();

  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${day}`,
  };
}

function formatConfirmationDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function CollectorStats() {
  const { token, logout } = useAuth();
  const { selectedPointId, setSelectedPointId } = useCollectorPoint();
  const [capacity, setCapacity] = useState<CapacityState>({
    status: 'loading',
  });
  const [monthly, setMonthly] = useState<MonthlyState>({
    status: 'loading',
  });
  const [pointState, setPointState] = useState<PointState>({
    status: 'loading',
  });
  const [reloadKey, setReloadKey] = useState(0);

  const handleError = useCallback(
    (cause: unknown) => {
      if (
        (cause instanceof CollectorMaterialsError ||
          cause instanceof PointCategoryApiError ||
          cause instanceof ReportApiError) &&
        cause.status === 401
      ) {
        logout();
      }
      if (
        cause instanceof CollectorMaterialsError ||
        cause instanceof PointCategoryApiError ||
        cause instanceof ReportApiError
      ) {
        return cause.message;
      }
      return 'Não foi possível carregar os dados do ponto.';
    },
    [logout]
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    listMyPoints(token)
      .then((points) => {
        if (!active) return;
        const point =
          points.find((item) => item.id === selectedPointId) ?? points[0];
        if (!point) {
          setCapacity({ status: 'empty' });
          setPointState({ status: 'empty' });
          setSelectedPointId(null);
          return;
        }

        if (selectedPointId && point.id !== selectedPointId) {
          setSelectedPointId(point.id);
          return;
        }

        setPointState({ status: 'ready', point });
        getCollectionPointMaterials(token, point)
          .then((result) => {
            if (active) setCapacity({ status: 'ready', totals: result.totals });
          })
          .catch((cause: unknown) => {
            if (active) {
              setCapacity({ status: 'error', message: handleError(cause) });
            }
          });
      })
      .catch((cause: unknown) => {
        if (active) {
          const message = handleError(cause);
          setCapacity({ status: 'error', message });
          setPointState({ status: 'error', message });
        }
      });

    return () => {
      active = false;
    };
  }, [token, handleError, reloadKey, selectedPointId, setSelectedPointId]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    getSummary(token, currentMonthFilters())
      .then((summary) => {
        if (active) {
          setMonthly({
            status: 'ready',
            weightKg: summary.totals.weightKg,
            variationPercent: summary.comparison.variationPercent,
          });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setMonthly({ status: 'error', message: handleError(cause) });
        }
      });

    return () => {
      active = false;
    };
  }, [token, handleError, reloadKey]);

  function retry() {
    setCapacity({ status: 'loading' });
    setMonthly({ status: 'loading' });
    setPointState({ status: 'loading' });
    setReloadKey((key) => key + 1);
  }

  const variation =
    monthly.status === 'ready' && monthly.variationPercent !== null
      ? `${monthly.variationPercent > 0 ? '+' : ''}${percent.format(monthly.variationPercent)}% vs. período anterior`
      : 'Sem base para comparação';
  const pointStatusLabel =
    pointState.status === 'ready'
      ? pointState.point.status === 'APPROVED'
        ? pointState.point.isOutdated === true
          ? 'Confirmação desatualizada'
          : pointState.point.isOutdated === false
            ? 'Ativo e verificado'
            : 'Status de confirmação indisponível'
        : pointState.point.status === 'PENDING'
          ? 'Aguardando aprovação'
          : 'Não ativo no mapa'
      : null;
  const isVerifiedPoint =
    pointState.status === 'ready' &&
    pointState.point.status === 'APPROVED' &&
    pointState.point.isOutdated === false;
  const needsPointAttention =
    pointState.status === 'ready' &&
    (pointState.point.isOutdated === true ||
      pointState.point.status === 'PENDING');
  const pointStatusTone = isVerifiedPoint
    ? 'bg-brand-light text-brand-dark'
    : needsPointAttention
      ? 'bg-amber-100 text-amber-800'
      : 'bg-slate-100 text-slate-700';
  const pointStatusDotTone = isVerifiedPoint
    ? 'bg-brand'
    : needsPointAttention
      ? 'bg-amber-600'
      : 'bg-slate-500';
  const confirmationDate =
    pointState.status === 'ready' && pointState.point.hoursConfirmedAt
      ? formatConfirmationDate(pointState.point.hoursConfirmedAt)
      : null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <StatCard label="Total recebido (mês)" icon={Scale}>
        {monthly.status === 'ready' ? (
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-slate-800">
              {kg.format(monthly.weightKg)}{' '}
              <span className="text-base font-semibold text-brand-muted">
                kg
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-brand">
              {monthly.variationPercent !== null &&
              monthly.variationPercent < 0 ? (
                <TrendingDown aria-hidden="true" className="size-3" />
              ) : (
                <TrendingUp aria-hidden="true" className="size-3" />
              )}
              {variation}
            </p>
          </div>
        ) : monthly.status === 'loading' ? (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando recebimentos…
          </p>
        ) : (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {monthly.message}
            </p>
            <Button size="sm" variant="outline" onClick={retry}>
              Tentar novamente
            </Button>
          </div>
        )}
      </StatCard>

      <StatCard label="Capacidade central" icon={Gauge}>
        {capacity.status === 'ready' ? (
          <div>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-800">
                {capacity.totals.occupancyPercent === null
                  ? '—'
                  : `${capacity.totals.occupancyPercent}%`}
              </span>
              <span className="text-xs font-medium text-brand-muted">
                {kg.format(capacity.totals.stockKg)} kg ocupados ·{' '}
                {capacity.totals.capacityKg > 0
                  ? `teto ${kg.format(capacity.totals.capacityKg)} kg`
                  : 'nenhum limite definido'}
              </span>
            </p>
            {capacity.totals.occupancyPercent === null ? (
              <p className="mt-2 text-xs text-slate-500">
                Não é possível calcular a ocupação sem limites configurados.
              </p>
            ) : (
              <div
                role="progressbar"
                aria-label="Capacidade utilizada"
                aria-valuenow={Math.max(
                  0,
                  Math.min(capacity.totals.occupancyPercent, 100)
                )}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-2 rounded-full bg-brand"
                  style={{
                    width: `${Math.max(0, Math.min(capacity.totals.occupancyPercent, 100))}%`,
                  }}
                />
              </div>
            )}
          </div>
        ) : capacity.status === 'loading' ? (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando capacidade…
          </p>
        ) : capacity.status === 'empty' ? (
          <p className="text-sm text-slate-500">
            Nenhum ponto de coleta cadastrado.
          </p>
        ) : (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {capacity.message}
            </p>
            <Button size="sm" variant="outline" onClick={retry}>
              Tentar novamente
            </Button>
          </div>
        )}
      </StatCard>

      <StatCard label="Status no mapa" icon={MapPinCheck}>
        {pointState.status === 'ready' ? (
          <div className="space-y-1">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${pointStatusTone}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${pointStatusDotTone}`}
              />
              {pointStatusLabel}
            </span>
            <p className="text-xs text-brand-muted">
              {confirmationDate
                ? `Horários confirmados em ${confirmationDate}`
                : 'Data da confirmação dos horários indisponível.'}
            </p>
          </div>
        ) : pointState.status === 'loading' ? (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando status do ponto…
          </p>
        ) : pointState.status === 'empty' ? (
          <p className="text-sm text-slate-500">
            Nenhum ponto de coleta cadastrado.
          </p>
        ) : (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {pointState.message}
            </p>
            <Button size="sm" variant="outline" onClick={retry}>
              Tentar novamente
            </Button>
          </div>
        )}
      </StatCard>
    </div>
  );
}
