import type { Metadata } from 'next';
import { ComingSoon } from '@/components/layout/ComingSoon';

export const metadata: Metadata = {
  title: 'Cooperativas Parceiras | EcoPonto Digital',
  description:
    'As cooperativas e os parceiros que recebem os materiais descartados pela rede EcoPonto.',
};

export default function Page() {
  return (
    <ComingSoon
      title="Cooperativas Parceiras"
      description="Esta página está sendo preparada. As cooperativas e os parceiros que recebem os materiais descartados pela rede EcoPonto."
    />
  );
}
