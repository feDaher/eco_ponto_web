'use client';

import { useState } from 'react';
import { History } from 'lucide-react';
import { SectionCard } from '@/components/point/SectionCard';
import { COLLECTOR_SECTIONS } from '@/lib/routes';
import { cn } from '@/lib/utils';
import {
  useReceivedDisposals,
  useUpdateDisposalStatus,
} from '@/hooks/use-collector';
import type { DisposalStatus } from '@/types/disposal';

const STATUS: Record<DisposalStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendente', className: 'bg-amber-100 text-amber-800' },
  CONFIRMED: {
    label: 'Confirmado',
    className: 'bg-brand-light text-brand-dark',
  },
  CANCELLED: { label: 'Cancelado', className: 'bg-slate-200 text-slate-700' },
};

const kg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const PAGE_SIZE = 10;

export function RecentReceipts() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, isPlaceholderData } =
    useReceivedDisposals({ page, pageSize: PAGE_SIZE });
  const update = useUpdateDisposalStatus();

  const receipts = data?.items ?? [];
  const totalPages = Math.max(data?.totalPages ?? 1, 1);
  const totalKg = receipts.reduce((sum, r) => sum + r.weightKg, 0);

  return (
    <SectionCard
      id={COLLECTOR_SECTIONS.history}
      title="Últimos recebimentos"
      aside={
        <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          Nesta Página: {kg.format(totalKg)} kg
        </span>
      }
    >
      {isLoading ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Carregando recebimentos...
        </p>
      ) : isError ? (
        <p role="alert" className="py-6 text-center text-sm text-red-600">
          {error instanceof Error
            ? error.message
            : 'Não foi possível carregar os recebimentos.'}
        </p>
      ) : receipts.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Nenhum recebimento encontrado.
        </p>
      ) : (
        <ul className="grid gap-2.5">
          {receipts.map((receipt) => {
            const status = STATUS[receipt.status];
            const busy =
              update.isPending && update.variables?.id === receipt.id;

            return (
              <li
                key={receipt.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/60 bg-surface p-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <time className="rounded-md border border-slate-200 bg-card px-2 py-1 text-xs font-bold text-slate-500">
                    {dateTime.format(new Date(receipt.disposedAt))}
                  </time>
                  <div>
                    <p className="font-bold text-slate-800">
                      {receipt.citizen?.name ?? 'Doador não identificado'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {receipt.category.name} · {receipt.collectionPoint.name}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-right">
                  <div>
                    <p className="font-extrabold text-slate-800">
                      {kg.format(receipt.weightKg)} kg
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {receipt.id.slice(0, 8)}
                    </p>
                  </div>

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
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          update.mutate({
                            id: receipt.id,
                            status: 'CONFIRMED',
                          })
                        }
                        className="rounded-md bg-brand px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          update.mutate({
                            id: receipt.id,
                            status: 'CANCELLED',
                          })
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {update.isError && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {update.error instanceof Error
            ? update.error.message
            : 'Não foi possível atualizar o status.'}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <History aria-hidden="true" className="size-3.5" />
          Página {page} de {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            disabled={page <= 1 || isPlaceholderData}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </button>
          <button
            type="button"
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            disabled={page >= totalPages || isPlaceholderData}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
