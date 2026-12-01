import type { Material } from '@/types/api';

const API_MATERIALS: Record<string, Material> = {
  BATTERIES: 'pilhas',
  ELECTRONICS: 'eletronicos',
  CELL_PHONES: 'eletronicos',
  COMPUTERS: 'eletronicos',
  PRINTERS: 'eletronicos',
  TELEVISIONS: 'eletronicos',
  PLASTIC: 'plastico',
  PAPER: 'papel',
  METALS: 'metal',
  GLASS: 'vidro',
  COOKING_OIL: 'oleo',
};

export function toMaterials(categories: string[]): Material[] {
  const materials = categories
    .map((code) => API_MATERIALS[code.trim().toUpperCase()])
    .filter((material): material is Material => Boolean(material));
  return [...new Set(materials)];
}

export function toWasteTypes(materials: Material[]): string[] {
  return Object.keys(API_MATERIALS).filter((code) =>
    materials.includes(API_MATERIALS[code])
  );
}
