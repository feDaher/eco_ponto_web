export type AuditAction =
  'ACCESS_DENIED' | 'RESOURCE_CHANGED' | 'AUDIT_LOG_VIEWED';

export type AuditLogUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type AuditLogItem = {
  id: string;
  createdAt: string;
  action: AuditAction;
  method: string | null;
  route: string | null;
  resourceId: string | null;
  statusCode: number | null;
  user: AuditLogUser | null;
};

export type AuditLogsQuery = {
  action?: AuditAction;
  userId?: string;
  from?: string;
  route?: string | null;
  to?: string;
  cursor?: string;
  limit?: number;
};

export type AuditLogsResponse = {
  items: AuditLogItem[];
  nextCursor: string | null;
};
