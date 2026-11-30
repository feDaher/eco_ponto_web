import { SectionCard } from '@/components/point/SectionCard';
import { cn } from '@/lib/utils';
import type { PointVolume } from '@/types/api';

const COLORS = [
  'bg-chart-1',
  'bg-chart-2',
  'bg-chart-3',
  'bg-chart-4',
  'bg-chart-5',
];

const kg = new Intl.NumberFormat('pt-BR');
const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

type TopPointsProps = {
  points: PointVolume[];
};

export function TopPoints({ points }: TopPointsProps) {
  const totalKg = points.reduce((total, item) => total + item.kg, 0);

  return (
    <SectionCard
      id="top-points"
      title="Top pontos de coleta"
      description="Ranking por volume segregado no período"
      aside={
        <span className="rounded-xl bg-surface-alt px-3 py-1.5 text-right">
          <span className="block text-[11px] font-semibold text-slate-500">
            Total
          </span>
          <span className="text-sm font-bold text-slate-800">
            {kg.format(totalKg)} kg
          </span>
        </span>
      }
    >
      {points.length === 0 ? (
        <p className="text-sm text-slate-500">
          Nenhum ponto com coleta registrada no período.
        </p>
      ) : (
        <ul className="grid gap-2">
          {points.map((point, index) => (
            <li key={point.id} className="rounded-xl bg-surface px-3 py-2.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      COLORS[index % COLORS.length]
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-800">
                      {point.name}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {[point.neighborhood, point.city]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="font-bold text-slate-800">
                    {kg.format(point.kg)} kg
                  </span>
                  <span className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-bold text-brand-dark">
                    {percent.format(point.percent)}%
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
