'use client';

import { useId, useState, type SubmitEvent } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { FIELD_CLASS } from '@/components/point/fieldStyles';
import { Button } from '@/components/ui/Button';
import { CAPACITY_MAX_KG } from '@/services/collectorMaterials';
import type { CollectorMaterial } from '@/types/collectorMaterials';
import { cn } from '@/lib/utils';

type MaterialItemProps = {
  material: CollectorMaterial;
  onToggle: (material: CollectorMaterial) => void;
  onLimitChange: (
    material: CollectorMaterial,
    capacityKg: number
  ) => Promise<boolean>;
  busy: boolean;
};

const kg = (value: number) => value.toLocaleString('pt-BR');

function validateLimit(value: string, stockKg: number) {
  const limit = Number(value);
  if (!value.trim() || !Number.isInteger(limit) || limit <= 0) {
    return { error: 'Informe um número inteiro de quilos maior que zero.' };
  }
  if (limit > CAPACITY_MAX_KG) {
    return { error: 'O limite máximo permitido é 100.000 kg.' };
  }
  if (limit < stockKg) {
    return {
      error: `O limite não pode ser menor que o estoque atual (${kg(stockKg)} kg).`,
    };
  }
  return { limit };
}

export function MaterialItem({
  material: m,
  onToggle,
  onLimitChange,
  busy,
}: MaterialItemProps) {
  const fieldId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fill = m.occupancyPercent;
  const paused = !m.isAccepting;
  const critical = m.level === 'CRITICAL' || m.level === 'FULL';
  const levelLabel = m.level
    ? {
        OK: 'Dentro do limite',
        WARNING: 'Atenção',
        CRITICAL: 'Quase cheio',
        FULL: 'Lotado',
      }[m.level]
    : 'Sem limite';

  function startEditing() {
    setDraft(m.capacityKg === null ? '' : String(m.capacityKg));
    setError(null);
    setEditing(true);
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateLimit(draft, m.stockKg);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    setError(null);
    if (await onLimitChange(m, result.limit)) setEditing(false);
  }

  return (
    <li
      className={cn(
        'rounded-2xl border p-4',
        paused && 'border-slate-200 bg-slate-100',
        critical &&
          'border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40',
        !paused && !critical && 'border-slate-200 bg-card'
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-800">{m.label}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{m.description}</p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] font-bold',
              paused && 'bg-slate-200 text-slate-600',
              critical &&
                'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
              !paused && !critical && 'bg-brand-light text-brand-dark'
            )}
          >
            {levelLabel}
          </span>
          {!m.isAccepting && (
            <span className="text-xs font-medium text-slate-600">
              Recepção pausada
            </span>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={m.isAccepting}
            aria-label={`Receber ${m.label}`}
            onClick={() => onToggle(m)}
            disabled={busy}
            className={cn(
              'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60',
              m.isAccepting ? 'bg-brand-solid' : 'bg-slate-300'
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
                m.isAccepting ? 'left-5.5' : 'left-0.5'
              )}
            />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-600">
          <strong>{kg(m.stockKg)} kg</strong> de{' '}
          {m.capacityKg === null ? 'sem limite' : `${kg(m.capacityKg)} kg`}
        </span>
        <span
          className={cn(
            'font-semibold',
            critical ? 'text-red-700 dark:text-red-300' : 'text-slate-600'
          )}
        >
          {fill === null
            ? 'Ocupação não calculada'
            : `${fill}% · ${levelLabel}`}
        </span>
      </div>

      {fill !== null && (
        <div
          role="progressbar"
          aria-label={`Ocupação de ${m.label}`}
          aria-valuenow={Math.max(0, Math.min(fill, 100))}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className={cn(
              'h-full rounded-full transition-all',
              critical && 'bg-red-600 dark:bg-red-500',
              !critical && paused && 'bg-slate-400',
              !paused && !critical && 'bg-brand-solid'
            )}
            style={{ width: `${Math.max(0, Math.min(fill, 100))}%` }}
          />
        </div>
      )}

      {editing ? (
        <form
          onSubmit={save}
          noValidate
          className="mt-3 flex flex-wrap items-start justify-end gap-2"
        >
          <div className="grid gap-1">
            <label htmlFor={fieldId} className="sr-only">
              Novo limite de {m.label} em kg
            </label>
            <div className="flex items-center gap-2">
              <input
                id={fieldId}
                type="number"
                inputMode="numeric"
                min={m.stockKg}
                max={CAPACITY_MAX_KG}
                step={1}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${fieldId}-error` : undefined}
                className={cn(FIELD_CLASS, 'min-h-8 w-28 py-1 text-sm')}
              />
              <span className="text-xs text-slate-500">kg</span>
            </div>
            {error && (
              <p
                id={`${fieldId}-error`}
                role="alert"
                className="max-w-64 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="cursor-pointer"
            onClick={() => setEditing(false)}
            disabled={busy}
          >
            <X aria-hidden="true" />
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            className="cursor-pointer"
            disabled={busy}
          >
            <Check aria-hidden="true" />
            Salvar
          </Button>
        </form>
      ) : (
        <div className="mt-3 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={startEditing}
            disabled={busy}
          >
            <SlidersHorizontal aria-hidden="true" />
            Alterar limite
          </Button>
        </div>
      )}
    </li>
  );
}
