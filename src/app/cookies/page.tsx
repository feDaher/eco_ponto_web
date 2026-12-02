import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Política de Cookies | EcoPonto Digital',
  description:
    'Quais cookies e armazenamentos locais o EcoPonto Digital usa e para quê.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Política de Cookies"
      description="Esta página está sendo preparada. Quais cookies e armazenamentos locais o EcoPonto Digital usa e para quê."
    />
  );
}
