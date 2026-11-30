export type Material =
  'pilhas' | 'eletronicos' | 'plastico' | 'papel' | 'vidro' | 'metal' | 'oleo';

export type PointStatus = 'pending' | 'approved' | 'rejected' | 'removed';

export type LatLng = {
  lat: number;
  lng: number;
};

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type CollectionPoint = LatLng & {
  id: string;
  slug: string;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  cep: string;
  materials: Material[];
  hours: string;
  status: PointStatus;
};

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type OpeningHours = {
  weekdays: Weekday[];
  opens: string;
  closes: string;
};

export type AcceptedItem = {
  name: string;
  material: Material;
  description: string;
};

export type QuantityUnit = 'kg' | 'unidade' | 'litros';

export type PointCapacity = {
  unit: QuantityUnit;
  individualLimit?: number;
  individualNote?: string;
  businessMinimum?: number;
  businessNote?: string;
};

export type Review = {
  id: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  date: string;
  neighborhood?: string;
  hidden?: boolean;
};

export type ModerationReview = {
  id: string;
  rating: Review['rating'];
  comment: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string };
  collectionPoint: { id: string; name: string };
};

export type PointVerification = {
  verified: boolean;
  monitored: boolean;
  lastVerifiedAt?: string;
  updatedAt: string;
};

export type PointAdditionalInfo = {
  parking?: string[];
  safeDisposal?: string[];
  receipts?: string[];
};

export type WasteDestination = {
  description: string;
  recycledTons?: number;
  landfillPercentage?: number;
  familiesBenefited?: number;
  partnerCooperatives?: number;
  reportUrl?: string;
};

export type PointDetails = CollectionPoint & {
  description: string;
  responsible: string;
  imageUrl?: string;
  verification: PointVerification;
  whatsapp?: {
    authorized: boolean;
    phone: string;
  };
  schedule: OpeningHours[];
  closedOnHolidays: boolean;
  acceptedItems: AcceptedItem[];
  capacity: PointCapacity;
  rules: string[];
  reviews: Review[];
  coverage?: {
    radiusKm?: number;
    description?: string;
  };
  additionalInfo?: PointAdditionalInfo;
  destination?: WasteDestination;
};

export type PointFilters = {
  bounds?: MapBounds;
  materials?: Material[];
  query?: string;
};

export type CategoryVolume = {
  name: string;
  kg: number;
};

export type WasteCategory = {
  id: string;
  name: string;
  active: boolean;
};

export type OutdatedPoint = Pick<
  PointDetails,
  'id' | 'slug' | 'name' | 'address' | 'neighborhood' | 'materials' | 'schedule'
> & {
  updatedAt: string;
  days: number | null;
};

export type PointVolume = {
  id: string;
  name: string;
  neighborhood: string | null;
  city: string;
  kg: number;
  percent: number;
};

export type DashboardStats = {
  periodFrom: string;
  periodTo: string;
  periodLabel: string;
  activePoints: number;
  collectedKg: number;
  collectedGrowth: number | null;
  disposals: number;
  registeredUsers: number;
  newUsers: number;
  traceability: number;
  co2SavedTons: number;
  treesEquivalent: number;
  categories: CategoryVolume[];
  topPoints: PointVolume[];
};

export type RequestCategory = 'community' | 'specialized' | 'retail';

export type Attachment = {
  name: string;
  description: string;
  kind: 'document' | 'photo';
};

export type PointRequest = CollectionPoint & {
  protocol: string;
  category?: RequestCategory;
  requester: string;
  cnpj?: string;
  contact: string;
  structure?: string;
  capacity?: string;
  submittedAt: string;
  photoCaption?: string;
  attachments: Attachment[];
};

export type ModerationDecision = 'approved' | 'rejected' | 'removed';

export type AuditEntry = {
  id: string;
  protocol: string;
  establishment: string;
  city: string;
  decision: ModerationDecision;
  analyst: string;
  decidedAt: string;
  reason?: string;
};

export type RegionMetrics = {
  approved: number;
  rejected: number;
  previousApprovalRate: number;
};

export type PendingPointDTO = {
  id: string;
  collectorId: string;
  name: string;
  description: string | null;
  city: string;
  address: string;
  latitude: string;
  longitude: string;
  wasteCategories: string[];
  status: 'PENDING';
  whatsappContact: string | null;
  hours?: {
    weekday: string;
    openTime: string;
    closeTime: string;
    isActive: boolean;
  }[];
  createdAt: string;
  updatedAt: string;
  collector: {
    id: string;
    name: string;
    email: string;
  };
};
