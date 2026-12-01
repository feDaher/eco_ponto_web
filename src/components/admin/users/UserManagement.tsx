'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { FIELD_CLASS } from '@/components/point/fieldStyles';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import {
  DEFAULT_USER_FILTERS,
  ROLE_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
  buildUsersReportHtml,
  filterUsers,
  type UserFilters,
  type UserSort,
} from '@/lib/users';
import { cn } from '@/lib/utils';
import {
  blockManagedUser,
  getManagedUsers,
  unblockManagedUser,
  updateManagedUserRole,
  UsersApiError,
} from '@/services/users';
import type { ManagedUser, ManagedUserStatus, UserRole } from '@/types/user';
import { PAGE_SIZES, UserPagination } from './UserPagination';

const ROLE_BADGE: Record<UserRole, string> = {
  CITIZEN: 'bg-brand-light text-brand-dark',
  COLLECTOR: 'bg-surface-strong text-brand-dark',
  ADMIN: 'bg-slate-100 text-slate-700',
};

const STATUS_BADGE: Record<ManagedUserStatus, string> = {
  active: 'bg-brand-light text-brand-dark',
  blocked: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
};

const STATUS_DOT: Record<ManagedUserStatus, string> = {
  active: 'bg-brand',
  blocked: 'bg-red-500',
};

type PendingAction =
  | {
      kind: 'toggle-block';
      user: ManagedUser;
    }
  | {
      kind: 'change-role';
      user: ManagedUser;
      nextRole: UserRole;
    };

function initials(name: string) {
  return name
    .replace(/^(Dra?|Eng)\.\s+/, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((part, index, parts) =>
      index === 0 || index === parts.length - 1 ? part[0] : ''
    )
    .join('')
    .toUpperCase();
}

const SELF_HINT = 'Você não pode alterar a própria conta.';

type UserManagementProps = {
  onUsersChange?: (users: ManagedUser[]) => void;
};

export function UserManagement({ onUsersChange }: UserManagementProps) {
  const { token, user: currentUser, logout } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState<UserFilters>(DEFAULT_USER_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  const syncUsers = useCallback(
    (nextUsers: ManagedUser[]) => {
      setUsers(nextUsers);
      onUsersChange?.(nextUsers);
    },
    [onUsersChange]
  );

  const handleError = useCallback(
    (error: unknown, fallback: string) => {
      if (error instanceof UsersApiError) {
        if (error.status === 401) {
          logout();
        }
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage(fallback);
    },
    [logout]
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    getManagedUsers(token)
      .then((list) => {
        if (!active) return;
        syncUsers(list);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof UsersApiError && error.status === 401) logout();
        setLoadError(
          error instanceof UsersApiError
            ? error.message
            : 'Não foi possível carregar os usuários.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, syncUsers, logout, reloadKey]);

  function reload() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  const filtered = useMemo(() => filterUsers(users, filters), [users, filters]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const hasActiveFilters =
    filters.query !== '' || filters.role !== 'all' || filters.status !== 'all';

  function openAction(action: PendingAction) {
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingAction(action);
  }

  function updateFilters(patch: Partial<UserFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  }

  function exportReport() {
    if (filtered.length === 0) {
      setStatusMessage('Nenhum usuário para exportar com os filtros atuais.');
      return;
    }

    const report = window.open('', '_blank');
    if (!report) {
      setStatusMessage('Permita pop-ups neste site para gerar o relatório.');
      return;
    }

    setStatusMessage(null);
    report.document.write(buildUsersReportHtml(filtered, new Date()));
    report.document.close();
    report.focus();
    report.print();
  }

  async function confirmPendingAction() {
    if (!pendingAction || submitting || !token) return;

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      let updated: ManagedUser;

      if (pendingAction.kind === 'toggle-block') {
        updated = pendingAction.user.isBlocked
          ? await unblockManagedUser(token, pendingAction.user.id)
          : await blockManagedUser(token, pendingAction.user.id);

        setStatusMessage(
          updated.isBlocked
            ? `Usuário ${updated.name} bloqueado com sucesso.`
            : `Usuário ${updated.name} desbloqueado com sucesso.`
        );
      } else {
        updated = await updateManagedUserRole(
          token,
          pendingAction.user.id,
          pendingAction.nextRole
        );
        setStatusMessage(
          `Perfil de ${updated.name} alterado para ${ROLE_LABELS[updated.role]}.`
        );
      }

      const nextList = users.map((item) =>
        item.id === updated.id ? updated : item
      );
      syncUsers(nextList);
      setPendingAction(null);
    } catch (error) {
      handleError(error, 'Não foi possível concluir a alteração.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Buscar usuário</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(event) => updateFilters({ query: event.target.value })}
            placeholder="Buscar por nome ou e-mail"
            className={cn(FIELD_CLASS, 'w-full pl-9')}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3 lg:flex">
          <label className="lg:w-44">
            <span className="sr-only">Filtrar por perfil</span>
            <select
              value={filters.role}
              onChange={(event) =>
                updateFilters({
                  role: event.target.value as UserFilters['role'],
                })
              }
              className={cn(FIELD_CLASS, 'w-full')}
            >
              <option value="all">Todos os perfis</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="lg:w-44">
            <span className="sr-only">Filtrar por situação</span>
            <select
              value={filters.status}
              onChange={(event) =>
                updateFilters({
                  status: event.target.value as UserFilters['status'],
                })
              }
              className={cn(FIELD_CLASS, 'w-full')}
            >
              <option value="all">Todas as situações</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="lg:w-44">
            <span className="sr-only">Ordenar</span>
            <select
              value={filters.sort}
              onChange={(event) =>
                updateFilters({ sort: event.target.value as UserSort })
              }
              className={cn(FIELD_CLASS, 'w-full')}
            >
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {filtered.length === users.length
            ? `${users.length} usuários cadastrados`
            : `${filtered.length} de ${users.length} usuários`}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() =>
                updateFilters({ ...DEFAULT_USER_FILTERS, sort: filters.sort })
              }
              className="ml-3 inline-flex cursor-pointer items-center gap-1 font-semibold text-brand hover:underline"
            >
              <X aria-hidden="true" className="size-3.5" />
              Limpar filtros
            </button>
          )}
        </p>
        <Button
          variant="outline"
          className="cursor-pointer"
          onClick={exportReport}
        >
          <Download aria-hidden="true" />
          Exportar PDF
        </Button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          <p>{loadError}</p>
          <Button variant="outline" size="sm" onClick={reload}>
            Tentar novamente
          </Button>
        </div>
      )}

      {statusMessage && (
        <p
          role="status"
          className="rounded-xl bg-brand-light px-4 py-3 text-sm font-medium text-brand-dark"
        >
          {statusMessage}
        </p>
      )}

      {pendingAction && (
        <Modal
          title={
            pendingAction.kind === 'change-role'
              ? 'Alterar perfil'
              : pendingAction.user.isBlocked
                ? 'Desbloquear usuário'
                : 'Bloquear usuário'
          }
          subtitle={`${pendingAction.user.name} · ${pendingAction.user.email}`}
          icon={
            pendingAction.kind === 'toggle-block' &&
            !pendingAction.user.isBlocked
              ? ShieldAlert
              : ShieldCheck
          }
          tone={
            pendingAction.kind === 'toggle-block' &&
            !pendingAction.user.isBlocked
              ? 'danger'
              : 'brand'
          }
          onClose={() => {
            if (!submitting) setPendingAction(null);
          }}
        >
          <p className="text-sm text-slate-700">
            {pendingAction.kind === 'toggle-block'
              ? pendingAction.user.isBlocked
                ? 'O usuário volta a conseguir entrar na plataforma.'
                : 'O usuário não conseguirá mais entrar na plataforma até ser desbloqueado.'
              : `O perfil passa de ${ROLE_LABELS[pendingAction.user.role]} para ${ROLE_LABELS[pendingAction.nextRole]}. As permissões mudam no próximo acesso.`}
          </p>
          {errorMessage && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300"
            >
              {errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setPendingAction(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={
                pendingAction.kind === 'toggle-block' &&
                !pendingAction.user.isBlocked
                  ? 'destructive'
                  : 'default'
              }
              disabled={submitting}
              onClick={() => void confirmPendingAction()}
            >
              {submitting ? 'Salvando…' : 'Confirmar'}
            </Button>
          </div>
        </Modal>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-100">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead className="bg-surface-alt text-[11px] tracking-wider text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-bold">
                Usuário
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Perfil
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Situação
              </th>
              <th scope="col" className="px-4 py-3 text-right font-bold">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Carregando usuários...
                </td>
              </tr>
            ) : (
              visible.map((user) => (
                <tr key={user.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-strong text-xs font-bold text-brand-dark"
                      >
                        {initials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          ROLE_BADGE[user.role]
                        )}
                      >
                        {ROLE_LABELS[user.role]}
                      </span>
                      <label className="sr-only" htmlFor={`role-${user.id}`}>
                        Alterar perfil de {user.name}
                      </label>
                      <select
                        id={`role-${user.id}`}
                        value={user.role}
                        disabled={submitting || user.id === currentUser?.id}
                        title={
                          user.id === currentUser?.id ? SELF_HINT : undefined
                        }
                        onChange={(event) => {
                          const nextRole = event.target.value as UserRole;
                          if (nextRole !== user.role) {
                            openAction({
                              kind: 'change-role',
                              user,
                              nextRole,
                            });
                          }
                        }}
                        className={cn(FIELD_CLASS, 'py-1 text-xs')}
                      >
                        {Object.entries(ROLE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        STATUS_BADGE[user.status]
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-1.5 rounded-full',
                          STATUS_DOT[user.status]
                        )}
                      />
                      {STATUS_LABELS[user.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting || user.id === currentUser?.id}
                      title={
                        user.id === currentUser?.id ? SELF_HINT : undefined
                      }
                      onClick={() => openAction({ kind: 'toggle-block', user })}
                    >
                      {user.isBlocked ? (
                        <>
                          <ShieldCheck aria-hidden="true" className="size-4" />
                          Desbloquear
                        </>
                      ) : (
                        <>
                          <ShieldAlert aria-hidden="true" className="size-4" />
                          Bloquear
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
              ))
            )}
            {!loading && !loadError && visible.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Nenhum usuário encontrado para os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <UserPagination
        page={currentPage}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </div>
  );
}
