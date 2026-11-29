export type DisposalStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export type Disposal = {
  id: string;
  weightKg: number;
  status: DisposalStatus;
  disposedAt: string;
  collectionPoint: {
    id: string;
    name: string;
  };
  category: {
    id: string;
    name: string;
  };
  citizen?: {
    id: string;
    name: string;
  } | null;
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

export type ReportsSummary = {
  filter: {
    from: string;
    to: string;
    categoryId?: string;
    region?: string;
    status?: DisposalStatus;
    search?: string;
  };
  totals: {
    disposals: number;
    weightKg: number;
    points: number;
  };
  comparison: {
    previousFrom: string;
    previousTo: string;
    weightKg: number;
    variationPercent: number | null;
  };
  co2: {
    avoidedKg: number;
    treesSaved: number;
  };
  activePoints: {
    total: number;
  };
  users: {
    scope: 'platform' | 'collector';
    total: number;
    newInPeriod: number;
  };
};
