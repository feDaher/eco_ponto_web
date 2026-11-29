// Retorna null quando não dá pra calcular (mês anterior = 0)
export function monthlyGrowth(
  current: number,
  previous: number
): number | null {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export const formatKg = (kg: number) =>
  `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;

export const formatGrowth = (g: number | null) =>
  g === null ? '—' : `${g > 0 ? '+' : ''}${g.toLocaleString('pt-BR')}%`;
