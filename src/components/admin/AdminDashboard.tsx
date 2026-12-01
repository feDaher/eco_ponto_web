'use client';

import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import { CategoryBreakdown } from '@/components/admin/CategoryBreakdown';
import { DashboardKpis } from '@/components/admin/DashboardKpis';
import { ImpactCard } from '@/components/admin/ImpactCard';
import { TopPoints } from '@/components/admin/TopPoints';
import { FIELD_CLASS, LABEL_CLASS } from '@/components/point/fieldStyles';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { formatDate } from '@/lib/points';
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

type LoadState =
  | { key: number; status: 'ready'; stats: DashboardStats }
  | { key: number; status: 'error'; message: string };

export function AdminDashboard() {
  const { token, logout } = useAuth();
  const [draft, setDraft] = useState<ReportFiltersState>(getInitialPeriod);
  const [applied, setApplied] = useState<ReportFiltersState>(getInitialPeriod);
  const [requestKey, setRequestKey] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const [lastStats, setLastStats] = useState<DashboardStats | null>(null);
  const [periodError, setPeriodError] = useState<string | null>(null);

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
      .then((stats) => {
        if (!active) return;
        setState({ key: requestKey, status: 'ready', stats });
        setLastStats(stats);
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            key: requestKey,
            status: 'error',
            message: toMessage(err),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [token, applied, requestKey, toMessage]);

  const current = state?.key === requestKey ? state : null;
  const isLoading = current === null;
  const stats = current?.status === 'ready' ? current.stats : lastStats;
  const error =
    periodError ?? (current?.status === 'error' ? current.message : null);
  const periodLabel = stats
    ? `${formatDate(stats.periodFrom)} a ${formatDate(stats.periodTo)}`
    : '—';

  function apply(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validatePeriod(draft.from, draft.to);
    setPeriodError(invalid);
    if (invalid) return;
    setApplied({ ...draft });
    setRequestKey((key) => key + 1);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={apply}
        noValidate
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-card p-4"
      >
        <label className={LABEL_CLASS}>
          De
          <input
            type="date"
            value={draft.from}
            max={draft.to}
            onChange={(event) =>
              setDraft({ ...draft, from: event.target.value })
            }
            className={FIELD_CLASS}
          />
        </label>
        <label className={LABEL_CLASS}>
          Até
          <input
            type="date"
            value={draft.to}
            min={draft.from}
            onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
        <Button type="submit" size="lg" disabled={isLoading}>
          Aplicar
        </Button>
        <p className="ml-auto rounded-full bg-surface-strong px-3 py-1.5 text-xs font-semibold text-brand-dark">
          Período: {periodLabel}
        </p>
      </form>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <p>{error}</p>
          {!periodError && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRequestKey((key) => key + 1)}
            >
              Tentar novamente
            </Button>
          )}
        </div>
      )}

      {!stats ? (
        isLoading && (
          <p className="text-sm text-slate-500" aria-busy="true">
            Carregando indicadores…
          </p>
        )
      ) : (
        <div
          aria-busy={isLoading}
          className={isLoading ? 'opacity-60 transition-opacity' : undefined}
        >
          <div className="space-y-6">
            <DashboardKpis stats={stats} />

            {stats.disposals === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-card p-10 text-center">
                <p className="text-base font-bold text-slate-900">
                  Sem descartes no período
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Não há registros de descarte de {periodLabel}. Os indicadores
                  de volume serão preenchidos assim que houver coleta.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <CategoryBreakdown
                    categories={stats.categories}
                    period={periodLabel}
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
          </div>
        </div>
      )}
    </div>
  );
}
