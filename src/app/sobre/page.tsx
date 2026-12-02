import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Sobre a Iniciativa | EcoPonto Digital',
  description:
    'Conheça a proposta do EcoPonto Digital e quem está por trás da rede de coleta de Manhuaçu.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Sobre a Iniciativa"
      description="Esta página está sendo preparada. Conheça a proposta do EcoPonto Digital e quem está por trás da rede de coleta de Manhuaçu."
    />
  );
}
