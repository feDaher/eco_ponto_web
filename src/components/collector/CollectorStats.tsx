'use client';

import { useEffect, useState } from 'react';
import {
  Gauge,
  MapPinCheck,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import {
  CollectorMaterialsError,
  getCollectionPointMaterials,
} from '@/services/collectorMaterials';
import { DisposalApiError, listReceivedDisposals } from '@/services/disposals';
import { ReportApiError, getSummary } from '@/services/reports';
import type { PointStatus } from '@/types/api';
import type { CollectionPointMaterialTotals } from '@/types/collectorMaterials';
import type { ReportFiltersState } from '@/types/reports';
import { useCollector } from './collectorContext';

const kg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const isoDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
});

type MonthlyState =
  | { pointId: string; status: 'error'; message: string }
  | {
      pointId: string;
      status: 'ready';
      weightKg: number;
      variationPercent: number | null;
      lastReceivedAt: string | null;
    };

type CapacityState =
  | { pointId: string; status: 'error'; message: string }
  | { pointId: string; status: 'ready'; totals: CollectionPointMaterialTotals };

function clampPercent(value: number) {
  return Math.max(0, Math.min(Math.round(value), 100));
}

function currentMonth(): ReportFiltersState {
  const today = isoDate.format(new Date());
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

const MAP_STATUS: Record<
  PointStatus,
  { label: string; badge: string; dot: string; hint: string }
> = {
  approved: {
    label: 'Ativo e verificado',
    badge: 'bg-brand-light text-brand-dark',
    dot: 'bg-brand',
    hint: 'Visível para os cidadãos no mapa.',
  },
  pending: {
    label: 'Em análise',
    badge:
      'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    dot: 'bg-amber-500',
    hint: 'Oculto no mapa até a aprovação.',
  },
  rejected: {
    label: 'Cadastro reprovado',
    badge: 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300',
    dot: 'bg-red-500',
    hint: 'Revise os dados do ponto e envie de novo.',
  },
  removed: {
    label: 'Inativo no mapa',
    badge: 'bg-slate-100 text-slate-700',
    dot: 'bg-slate-400',
    hint: 'O ponto não aparece para os cidadãos.',
  },
};

export function CollectorStats() {
  const { token, logout } = useAuth();
  const { loading, selectedPoint: point } = useCollector();
  const pointId = point?.id ?? null;
  const [monthlyState, setMonthlyState] = useState<MonthlyState | null>(null);
  const [capacityState, setCapacityState] = useState<CapacityState | null>(
    null
  );

  useEffect(() => {
    if (!token || !pointId) return;
    let active = true;

    Promise.all([
      getSummary(token, currentMonth()),
      listReceivedDisposals(token, {
        collectionPointId: pointId,
        page: 1,
        pageSize: 1,
      }),
    ])
      .then(([summary, last]) => {
        if (!active) return;
        setMonthlyState({
          pointId,
          status: 'ready',
          weightKg: summary.totals.weightKg,
          variationPercent: summary.comparison.variationPercent,
          lastReceivedAt: last.items[0]?.disposedAt ?? null,
        });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const known =
          cause instanceof ReportApiError || cause instanceof DisposalApiError;
        if (known && cause.status === 401) logout();
        setMonthlyState({
          pointId,
          status: 'error',
          message: known
            ? cause.message
            : 'Não foi possível carregar o total do mês.',
        });
      });

    return () => {
      active = false;
    };
  }, [token, pointId, logout]);

  useEffect(() => {
    if (!token || !point) return;
    let active = true;

    getCollectionPointMaterials(token, point)
      .then((data) => {
        if (active) {
          setCapacityState({
            pointId: point.id,
            status: 'ready',
            totals: data.totals,
          });
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof CollectorMaterialsError && cause.status === 401) {
          logout();
        }
        setCapacityState({
          pointId: point.id,
          status: 'error',
          message:
            cause instanceof CollectorMaterialsError
              ? cause.message
              : 'Não foi possível carregar a capacidade.',
        });
      });

    return () => {
      active = false;
    };
  }, [token, point, logout]);

  const monthly = monthlyState?.pointId === pointId ? monthlyState : null;
  const capacity =
    point && capacityState?.pointId === point.id ? capacityState : null;
  const totals = capacity?.status === 'ready' ? capacity.totals : null;
  const usage =
    totals?.occupancyPercent == null
      ? null
      : clampPercent(totals.occupancyPercent);
  const status = point ? MAP_STATUS[point.status] : null;

  const hint = !point
    ? 'Cadastre um ponto para aparecer no mapa.'
    : point.isOutdated
      ? 'Horários desatualizados: confirme os horários do ponto.'
      : point.status === 'approved' && point.hoursConfirmedAt
        ? `Horários confirmados em ${dateFormat.format(new Date(point.hoursConfirmedAt))}.`
        : status?.hint;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <StatCard label="Total recebido (mês)" icon={Scale}>
        {monthly?.status === 'error' ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {monthly.message}
          </p>
        ) : !monthly ? (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando recebimentos…
          </p>
        ) : (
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
              {monthly.variationPercent === null
                ? 'Sem base no período anterior'
                : `${monthly.variationPercent > 0 ? '+' : ''}${percent.format(monthly.variationPercent)}% vs. período anterior`}
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              {monthly.lastReceivedAt
                ? `Último recebimento em ${dateTimeFormat.format(new Date(monthly.lastReceivedAt))}`
                : 'Nenhum recebimento ainda.'}
            </p>
          </div>
        )}
      </StatCard>

      <StatCard label="Capacidade central" icon={Gauge}>
        {!point && !loading ? (
          <p className="text-sm text-slate-500">
            Nenhum ponto de coleta cadastrado.
          </p>
        ) : capacity?.status === 'error' ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {capacity.message}
          </p>
        ) : !totals ? (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando capacidade…
          </p>
        ) : (
          <div>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-800">
                {usage === null ? '—' : `${usage}%`}
              </span>
              <span className="text-xs font-medium text-brand-muted">
                {totals.capacityKg > 0
                  ? `${kg.format(totals.stockKg)} / ${kg.format(totals.capacityKg)} kg`
                  : `${kg.format(totals.stockKg)} kg · sem limite definido`}
              </span>
            </p>
            {usage !== null && (
              <div
                role="progressbar"
                aria-label="Capacidade utilizada"
                aria-valuenow={usage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-2 rounded-full bg-brand-solid"
                  style={{ width: `${usage}%` }}
                />
              </div>
            )}
          </div>
        )}
      </StatCard>

      <StatCard label="Status no mapa" icon={MapPinCheck}>
        <div className="space-y-1">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
              status?.badge ?? 'bg-slate-100 text-slate-700'
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-1.5 rounded-full',
                status?.dot ?? 'bg-slate-400'
              )}
            />
            {status?.label ?? 'Sem ponto vinculado'}
          </span>
          <p className="text-xs text-brand-muted">{hint}</p>
        </div>
      </StatCard>
    </div>
  );
}
