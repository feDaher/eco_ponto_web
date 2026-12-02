import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Termos de Uso | EcoPonto Digital',
  description: 'As regras de uso da plataforma EcoPonto Digital.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Termos de Uso"
      description="Esta página está sendo preparada. As regras de uso da plataforma EcoPonto Digital."
    />
  );
}
