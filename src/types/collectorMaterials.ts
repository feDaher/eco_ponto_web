export type MaterialLevel = 'OK' | 'WARNING' | 'CRITICAL' | 'FULL';

export type CollectorMaterial = {
  categoryId: string;
  code: string;
  label: string;
  description: string | null;
  stockKg: number;
  capacityKg: number | null;
  occupancyPercent: number | null;
  level: MaterialLevel | null;
  isAccepting: boolean;
};

export type CollectionPointMaterialTotals = {
  stockKg: number;
  capacityKg: number;
  occupancyPercent: number | null;
  criticalCount: number;
};

export type CollectionPointMaterials = {
  categories: CollectorMaterial[];
  totals: CollectionPointMaterialTotals;
};
