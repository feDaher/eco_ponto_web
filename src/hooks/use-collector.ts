import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  getDisposal,
  getMyCollectionPoints,
  getReceivedDisposals,
  getReportsSummary,
  getWasteCategories,
  updateDisposalStatus,
} from '@/services/disposals';
import type { ReceivedFilters } from '@/types/disposal';

export const keys = {
  received: (f: ReceivedFilters) => ['disposals', 'received', f] as const,
  detail: (id: string) => ['disposals', 'detail', id] as const,
  summary: ['reports', 'summary'] as const,
  lastCheckIn: ['disposals', 'last-check-in'] as const,
  categories: ['waste-categories'] as const,
  myCollectionPoints: ['collection-points', 'mine'] as const,
};

export function useReceivedDisposals(filters: ReceivedFilters) {
  return useQuery({
    queryKey: keys.received(filters),
    queryFn: () => getReceivedDisposals(filters),
    placeholderData: keepPreviousData,
  });
}

export function useDisposal(id: string | null) {
  return useQuery({
    queryKey: keys.detail(id ?? ''),
    queryFn: () => getDisposal(id!),
    enabled: !!id,
  });
}

export function useUpdateDisposalStatus() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (v: { id: string; status: 'CONFIRMED' | 'CANCELLED' }) =>
      updateDisposalStatus(v.id, v.status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['disposals'] });
      qc.invalidateQueries({ queryKey: keys.summary });
    },
  });
}

export function useCollectorStats() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = String(
    new Date(year, now.getMonth() + 1, 0).getDate()
  ).padStart(2, '0');

  const from = `${year}-${month}-01`;
  const to = `${year}-${month}-${lastDay}`;

  const summary = useQuery({
    queryKey: [...keys.summary, from, to],
    queryFn: () => getReportsSummary(from, to),
  });

  const last = useQuery({
    queryKey: keys.lastCheckIn,
    queryFn: () => getReceivedDisposals({ page: 1, pageSize: 1 }),
  });

  const s = summary.data;

  return {
    isLoading: summary.isLoading || last.isLoading,
    isError: summary.isError || last.isError,
    monthlyKg: s?.totals.weightKg ?? 0,
    monthlyGrowth: s?.comparison.variationPercent ?? null,
    lastCheckIn: last.data?.items[0]?.disposedAt ?? null,
  };
}

export function useWasteCategories() {
  return useQuery({
    queryKey: keys.categories,
    queryFn: getWasteCategories,
    staleTime: 5 * 60_000,
  });
}

export function useAcceptedReceiptCategories() {
  const points = useQuery({
    queryKey: keys.myCollectionPoints,
    queryFn: getMyCollectionPoints,
    staleTime: 5 * 60_000,
  });

  const categoryMap = new Map<string, { id: string; label: string }>();

  for (const point of points.data ?? []) {
    for (const category of point.categoryApprovals ?? []) {
      if (category.approvalStatus === 'APPROVED' && category.isAccepting) {
        categoryMap.set(category.categoryId, {
          id: category.categoryId,
          label: category.name,
        });
      }
    }
  }

  return {
    categories: Array.from(categoryMap.values()),
    isLoading: points.isLoading,
    isError: points.isError,
  };
}
