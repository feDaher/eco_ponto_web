import { RequireRole } from '@/components/auth/RequireRole';
import { CollectorPointProvider } from '@/context/CollectorPointContext';

export default function CollectorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <RequireRole roles={['COLLECTOR', 'ADMIN']}>
      <CollectorPointProvider>{children}</CollectorPointProvider>
    </RequireRole>
  );
}
