import { getByCategory, getByPoint, getSummary } from '@/services/reports';
import type { DashboardStats } from '@/types/api';
import type { ReportFiltersState } from '@/types/reports';

const TOP_POINTS = 5;

export async function getDashboardStats(
  token: string,
  filters: ReportFiltersState
): Promise<DashboardStats> {
  const [summary, categories, topPoints] = await Promise.all([
    getSummary(token, filters),
    getByCategory(token, filters),
    getByPoint(token, filters),
  ]);

  const totalKg = categories.reduce((sum, row) => sum + row.weightKg, 0);
  const kgComDestino = categories
    .filter((row) => row.destinador !== null)
    .reduce((sum, row) => sum + row.weightKg, 0);

  return {
    periodFrom: summary.filter.from,
    periodTo: summary.filter.to,
    activePoints: summary.activePoints.total,
    collectedKg: summary.totals.weightKg,
    collectedGrowth: summary.comparison.variationPercent,
    disposals: summary.totals.disposals,
    registeredUsers: summary.users.total,
    newUsers: summary.users.newInPeriod,
    traceability:
      totalKg > 0 ? Math.round((kgComDestino / totalKg) * 1000) / 10 : 0,
    co2SavedTons: summary.co2.avoidedKg / 1000,
    treesEquivalent: summary.co2.treesSaved,
    categories: categories.map((row) => ({
      name: row.displayName,
      kg: row.weightKg,
    })),
    topPoints: [...topPoints]
      .sort((a, b) => b.weightKg - a.weightKg)
      .slice(0, TOP_POINTS)
      .map((row) => ({
        id: row.collectionPointId,
        name: row.name,
        neighborhood: row.neighborhood,
        city: row.city,
        kg: row.weightKg,
        percent: row.percentage,
      })),
  };
}
