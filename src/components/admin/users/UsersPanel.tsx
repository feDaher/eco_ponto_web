'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { SectionCard } from '@/components/point/SectionCard';
import type { ManagedUser } from '@/types/user';
import { UserManagement } from './UserManagement';
import { UserStats } from './UserStats';

export function UsersPanel() {
  const [users, setUsers] = useState<ManagedUser[]>([]);

  return (
    <>
      <UserStats users={users} />

      <SectionCard
        id="users"
        title="Usuários cadastrados"
        description="Filtre por perfil e situação, ordene a lista, altere perfis ou bloqueie acessos."
        icon={Users}
      >
        <UserManagement onUsersChange={setUsers} />
      </SectionCard>
    </>
  );
}
