import { apiFetch } from '@/lib/api';
import type {
  Disposal,
  DisposalStatus,
  Paginated,
  ReceivedFilters,
  ReportsSummary,
} from '@/types/disposal';

export const getReceivedDisposals = (filters: ReceivedFilters) =>
  apiFetch<Paginated<Disposal>>('/disposals/received', { params: filters });

export const getDisposal = (id: string) =>
  apiFetch<Disposal>(`/disposals/${id}`);

export const updateDisposalStatus = (
  id: string,
  status: Exclude<DisposalStatus, 'PENDING'>
) =>
  apiFetch<Disposal>(`/disposals/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const getReportsSummary = (from: string, to: string) =>
  apiFetch<ReportsSummary>('/reports/summary', {
    params: { from, to },
  });

export type WasteCategory = {
  id: string;
  name: string;
  code?: string;
};

export const getWasteCategories = () =>
  apiFetch<WasteCategory[]>('/waste-categories');

export type CollectorPointCategoryApproval = {
  categoryId: string;
  name: string;
  approvalStatus: 'PENDING' | 'APPROVED';
  isAccepting: boolean;
  capacityKg: number | null;
};

export type CollectorPointMine = {
  id: string;
  name: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'INACTIVE';
  categoryApprovals?: CollectorPointCategoryApproval[];
};

export const getMyCollectionPoints = () =>
  apiFetch<CollectorPointMine[]>('/collection-points/mine');

export type CreateCounterDisposalInput = {
  categoryId: string;
  weightKg: number;
  donorId?: string;
  destination?: string;
};

// A rota de registro no balcão ainda não existe no backend.
export const createCounterDisposal = (input: CreateCounterDisposalInput) => {
  void input;
  return Promise.reject(
    new Error('Rota de registro no balcão ainda não existe no back')
  );
};
