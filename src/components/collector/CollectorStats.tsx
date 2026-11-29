'use client';

import { Gauge, MapPinCheck, Scale, TrendingUp } from 'lucide-react';
import { StatCard } from '@/components/ui/StatCard';
import { collectorStats } from '@/data/mockCollector';
import { useCollectorStats } from '@/hooks/use-collector';
import { formatGrowth } from '@/lib/collector-stats';

const kg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function CollectorStats() {
  // TODO: storedKg/capacityKg seguem no mock (task de capacidade)
  const { storedKg, capacityKg } = collectorStats;
  const usage = Math.round((storedKg / capacityKg) * 100);
  const { monthlyKg, monthlyGrowth, lastCheckIn, isLoading, isError } =
    useCollectorStats();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <StatCard label="Total recebido (mês)" icon={Scale}>
        {isError ? (
          <p role="alert" className="text-xs text-red-600">
            Não foi possível carregar o total do mês.
          </p>
        ) : (
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-slate-800">
              {isLoading ? '—' : kg.format(monthlyKg)}{' '}
              <span className="text-base font-semibold text-brand-muted">
                kg
              </span>
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-brand">
              <TrendingUp aria-hidden="true" className="size-3" />
              {isLoading ? '—' : formatGrowth(monthlyGrowth)} vs. mês anterior
            </p>
          </div>
        )}
      </StatCard>

      <StatCard label="Capacidade central" icon={Gauge}>
        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-800">
              {usage}%
            </span>
            <span className="text-xs font-medium text-brand-muted">
              {kg.format(storedKg)} / {kg.format(capacityKg)} kg
            </span>
          </p>
          <div
            role="progressbar"
            aria-label="Capacidade utilizada"
            aria-valuenow={usage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-2 rounded-full bg-brand"
              style={{ width: `${usage}%` }}
            />
          </div>
        </div>
      </StatCard>

      <StatCard label="Status no mapa" icon={MapPinCheck}>
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-brand"
            />
            Ativo e verificado
          </span>
          <p className="text-xs text-brand-muted">
            {isLoading
              ? 'Carregando...'
              : lastCheckIn
                ? `Último recebimento em ${dateTime.format(new Date(lastCheckIn))}`
                : 'Nenhum recebimento ainda'}
          </p>
        </div>
      </StatCard>
    </div>
  );
}
