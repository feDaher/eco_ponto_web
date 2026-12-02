import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Fale Conosco | EcoPonto Digital',
  description: 'Canais de contato com a equipe do EcoPonto Digital.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Fale Conosco"
      description="Esta página está sendo preparada. Canais de contato com a equipe do EcoPonto Digital."
    />
  );
}
