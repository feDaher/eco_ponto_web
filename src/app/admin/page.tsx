import { AdminDashboard } from '@/components/admin/AdminDashboard';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-1 text-xs font-semibold text-brand-dark">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
          Painel de inteligência municipal
        </p>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Visão executiva e gestão operacional
        </h1>
        <p className="text-sm text-slate-600">
          Monitoramento consolidado dos ecopontos do polo regional Manhuaçu.
        </p>
      </header>

      <AdminDashboard />
    </div>
  );
}
