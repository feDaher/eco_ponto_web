import type { DisposalStatus } from '@/types/reports';

export type { DisposalStatus };

export type Disposal = {
  id: string;
  weightKg: number;
  status: DisposalStatus;
  disposedAt: string;
  collectionPoint: { id: string; name: string };
  category: { id: string; name: string };
  citizen: { id: string; name: string } | null;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ReceivedFilters = {
  status?: DisposalStatus;
  categoryId?: string;
  collectionPointId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};
