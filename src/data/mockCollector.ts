export type ReceiptDestination = {
  id: string;
  label: string;
  description: string;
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
