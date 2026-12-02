import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Política de Privacidade | EcoPonto Digital',
  description:
    'Como o EcoPonto Digital coleta, usa e protege os seus dados pessoais.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Política de Privacidade"
      description="Esta página está sendo preparada. Como o EcoPonto Digital coleta, usa e protege os seus dados pessoais."
    />
  );
}
