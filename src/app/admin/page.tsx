'use client';

import { useCallback, useEffect, useState } from 'react';
import { CategoryBreakdown } from '@/components/admin/CategoryBreakdown';
import { DashboardKpis } from '@/components/admin/DashboardKpis';
import { ImpactCard } from '@/components/admin/ImpactCard';
import { TopPoints } from '@/components/admin/TopPoints';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { getDashboardStats } from '@/services/dashboard';
import { ReportApiError, validatePeriod } from '@/services/reports';
import type { DashboardStats } from '@/types/api';
import type { ReportFiltersState } from '@/types/reports';

function getInitialPeriod(): ReportFiltersState {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());

  return { from: `${today.slice(0, 8)}01`, to: today };
}

export default function AdminDashboardPage() {
  const { token, logout } = useAuth();
  const [draft, setDraft] = useState<ReportFiltersState>(getInitialPeriod);
  const [applied, setApplied] = useState<ReportFiltersState>(getInitialPeriod);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const toMessage = useCallback(
    (err: unknown) => {
      if (err instanceof ReportApiError) {
        if (err.status === 401) logout();
        return err.message;
      }
      return 'Não foi possível carregar o painel. Tente novamente.';
    },
    [logout]
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    getDashboardStats(token, applied)
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((err: unknown) => {
        if (active) setError(toMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, applied, toMessage]);

  function apply(next: ReportFiltersState) {
    const invalid = validatePeriod(next.from, next.to);
    if (invalid) {
      setError(invalid);
      return;
    }

    setError(null);
    setIsLoading(true);
    setApplied({ ...next });
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-1 text-xs font-semibold text-brand-dark">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-brand"
            />
            Painel de inteligência municipal
          </p>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Visão executiva e gestão operacional
          </h1>
          <p className="text-sm text-slate-600">
            Monitoramento consolidado dos ecopontos do polo regional Manhuaçu.
          </p>
        </div>
        <p className="rounded-full bg-surface-strong px-3 py-1.5 text-xs font-semibold text-brand-dark">
          Período: {stats?.periodLabel ?? '—'}
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-card p-4">
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
          De
          <input
            type="date"
            value={draft.from}
            max={draft.to}
            onChange={(event) =>
              setDraft({ ...draft, from: event.target.value })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
          Até
          <input
            type="date"
            value={draft.to}
            min={draft.from}
            onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          />
        </label>
        <Button
          size="lg"
          className="cursor-pointer"
          disabled={isLoading}
          onClick={() => apply(draft)}
        >
          Aplicar
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {isLoading && !stats ? (
        <p className="text-sm text-slate-500">Carregando indicadores…</p>
      ) : (
        stats && (
          <>
            <DashboardKpis stats={stats} />

            {stats.disposals === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-card p-10 text-center">
                <p className="text-base font-bold text-slate-900">
                  Sem descartes no período
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Não há registros de descarte entre {stats.periodFrom} e{' '}
                  {stats.periodTo}. Os indicadores de volume serão preenchidos
                  assim que houver coleta.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <CategoryBreakdown
                    categories={stats.categories}
                    period={stats.periodLabel}
                  />
                </div>
                <div className="space-y-6 xl:col-span-2">
                  <ImpactCard
                    co2SavedTons={stats.co2SavedTons}
                    treesEquivalent={stats.treesEquivalent}
                  />
                  <TopPoints points={stats.topPoints} />
                </div>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}
