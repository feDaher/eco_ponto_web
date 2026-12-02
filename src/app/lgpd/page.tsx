import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Conformidade LGPD | EcoPonto Digital',
  description:
    'Como o EcoPonto Digital atende à Lei Geral de Proteção de Dados e como exercer seus direitos.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Conformidade LGPD"
      description="Esta página está sendo preparada. Como o EcoPonto Digital atende à Lei Geral de Proteção de Dados e como exercer seus direitos."
    />
  );
}
