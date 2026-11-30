'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, History, Loader2, X } from 'lucide-react';
import { SectionCard } from '@/components/point/SectionCard';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { COLLECTOR_SECTIONS } from '@/lib/routes';
import { cn } from '@/lib/utils';
import {
  DisposalApiError,
  listReceivedDisposals,
  updateDisposalStatus,
} from '@/services/disposals';
import type { Disposal, DisposalStatus, Paginated } from '@/types/disposal';
import { useCollector } from './collectorContext';

const STATUS: Record<DisposalStatus, { label: string; className: string }> = {
  PENDING: {
    label: 'Pendente',
    className:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  },
  CONFIRMED: {
    label: 'Confirmado',
    className: 'bg-brand-light text-brand-dark',
  },
  CANCELLED: { label: 'Cancelado', className: 'bg-slate-200 text-slate-700' },
};

const kg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const PAGE_SIZE = 10;

type LoadState =
  | { key: string; status: 'error'; message: string }
  | { key: string; status: 'ready'; data: Paginated<Disposal> };

export function RecentReceipts() {
  const { token, logout } = useAuth();
  const { selectedPoint } = useCollector();
  const pointId = selectedPoint?.id ?? null;
  const labelOf = (category: Disposal['category']) =>
    selectedPoint?.categories.find((item) => item.categoryId === category.id)
      ?.label ?? category.name;
  const [pageByPoint, setPageByPoint] = useState<Record<string, number>>({});
  const [state, setState] = useState<LoadState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const page = pointId ? (pageByPoint[pointId] ?? 1) : 1;
  const requestKey = `${pointId}:${page}:${reloadKey}`;

  const handleError = useCallback(
    (cause: unknown, fallback: string) => {
      if (cause instanceof DisposalApiError) {
        if (cause.status === 401) logout();
        return cause.message;
      }
      return fallback;
    },
    [logout]
  );

  useEffect(() => {
    if (!token || !pointId) return;
    let active = true;
    const key = `${pointId}:${page}:${reloadKey}`;

    listReceivedDisposals(token, {
      collectionPointId: pointId,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((data) => {
        if (active) setState({ key, status: 'ready', data });
      })
      .catch((cause: unknown) => {
        if (active) {
          setState({
            key,
            status: 'error',
            message: handleError(
              cause,
              'Não foi possível carregar os recebimentos.'
            ),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [token, pointId, page, reloadKey, handleError]);

  const current = state?.key === requestKey ? state : null;
  const data = current?.status === 'ready' ? current.data : null;
  const receipts = data?.items ?? [];
  const totalPages = Math.max(data?.totalPages ?? 1, 1);
  const totalKg = receipts.reduce((sum, receipt) => sum + receipt.weightKg, 0);

  function goTo(nextPage: number) {
    if (!pointId) return;
    setPageByPoint((pages) => ({ ...pages, [pointId]: nextPage }));
  }

  async function decide(
    receipt: Disposal,
    status: Exclude<DisposalStatus, 'PENDING'>
  ) {
    if (!token) return;
    setBusyId(receipt.id);
    setActionError(null);
    try {
      await updateDisposalStatus(token, receipt.id, status);
    } catch (cause) {
      setActionError(
        handleError(cause, 'Não foi possível atualizar o status.')
      );
    } finally {
      setBusyId(null);
      setReloadKey((key) => key + 1);
    }
  }

  return (
    <SectionCard
      id={COLLECTOR_SECTIONS.history}
      title="Últimos recebimentos"
      aside={
        data && (
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            Nesta página: {kg.format(totalKg)} kg
          </span>
        )
      }
    >
      {actionError && (
        <p
          role="alert"
          className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {actionError}
        </p>
      )}

      {!pointId ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Cadastre um ponto de coleta para receber descartes.
        </p>
      ) : current?.status === 'error' ? (
        <div role="alert" className="space-y-3 py-6 text-center text-sm">
          <p className="text-red-700 dark:text-red-300">{current.message}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Tentar novamente
          </Button>
        </div>
      ) : !data ? (
        <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">
          Carregando recebimentos…
        </p>
      ) : receipts.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Nenhum recebimento neste ponto ainda.
        </p>
      ) : (
        <ul className="grid gap-2.5">
          {receipts.map((receipt) => {
            const status = STATUS[receipt.status];
            const busy = busyId === receipt.id;

            return (
              <li
                key={receipt.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/60 bg-surface p-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <time
                    dateTime={receipt.disposedAt}
                    className="rounded-md border border-slate-200 bg-card px-2 py-1 text-xs font-bold text-slate-500"
                  >
                    {dateTime.format(new Date(receipt.disposedAt))}
                  </time>
                  <div>
                    <p className="font-bold text-slate-800">
                      {receipt.citizen?.name ?? 'Doador não identificado'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {labelOf(receipt.category)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-right">
                  <p className="font-extrabold text-slate-800">
                    {kg.format(receipt.weightKg)} kg
                  </p>
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[11px] font-bold',
                      status.className
                    )}
                  >
                    {status.label}
                  </span>

                  {receipt.status === 'PENDING' && (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() => void decide(receipt, 'CONFIRMED')}
                        aria-label={`Confirmar recebimento de ${kg.format(receipt.weightKg)} kg`}
                      >
                        {busy ? (
                          <Loader2
                            aria-hidden="true"
                            className="animate-spin"
                          />
                        ) : (
                          <Check aria-hidden="true" />
                        )}
                        Confirmar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId !== null}
                        onClick={() => void decide(receipt, 'CANCELLED')}
                        aria-label={`Cancelar recebimento de ${kg.format(receipt.weightKg)} kg`}
                      >
                        <X aria-hidden="true" />
                        Cancelar
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <History aria-hidden="true" className="size-3.5" />
            Página {page} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => goTo(page - 1)}
            >
              Anterior
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => goTo(page + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
