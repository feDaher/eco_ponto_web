export type UserRole = 'CITIZEN' | 'COLLECTOR' | 'ADMIN';

export type UserPreferences = {
  collectionAlerts: boolean;
  monthlyReports: boolean;
  cooperativeContact: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  role: UserRole;
  nickname?: string | null;
  preferences?: UserPreferences;
};

export type Session = {
  token: string;
  expiresAt: number;
  user: User;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  role: Exclude<UserRole, 'ADMIN'>;
};

export type ManagedUserStatus = 'active' | 'blocked';

export type ApiManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
};

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  status: ManagedUserStatus;
};
