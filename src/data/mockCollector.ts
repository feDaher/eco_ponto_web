export type ReceiptDestination = {
  id: string;
  label: string;
  description: string;
};

export type ReceiptStatus = 'sorted' | 'awaiting';

export type CollectorReceipt = {
  id: string;
  time: string;
  donor: string;
  donorType: string;
  description: string;
  weightKg: number;
  status: ReceiptStatus;
};

export const collectorStats = {
  monthlyKg: 1420,
  monthlyGrowth: 12,
};

export const receiptDestinations: ReceiptDestination[] = [
  {
    id: 'decharacterization',
    label: 'Para descaracterização',
    description: 'Sucata eletrônica para moagem e refino.',
  },
  {
    id: 'reuse',
    label: 'Reutilização / peças',
    description: 'Equipamento íntegro para recondicionamento social.',
  },
];

export const recentReceipts: CollectorReceipt[] = [
  {
    id: '#REC-8821',
    time: '14:15',
    donor: 'João M. Silva',
    donorType: 'Munícipe',
    description: '2 laptops e carregadores periféricos',
    weightKg: 12.5,
    status: 'sorted',
  },
  {
    id: '#MTR-2026-0914',
    time: '11:30',
    donor: 'Alfa Contabilidade Ltda.',
    donorType: 'PJ / Gerador',
    description: 'Gabinetes desktop, placas e cabos estruturados',
    weightKg: 45,
    status: 'awaiting',
  },
  {
    id: '#REC-8819',
    time: '09:45',
    donor: 'Maria Oliveira',
    donorType: 'Munícipe',
    description: 'Aparelhos celulares antigos e baterias alcalinas comuns',
    weightKg: 3.2,
    status: 'sorted',
  },
];
