// Firestore collection name constants
// Always use these constants instead of hardcoding collection names

export const COLLECTIONS = {
  USERS: 'users',
  INVITES: 'invites',
  SERVICES: 'services',
  REQUESTS: 'requests',
  COMMENTS: 'comments',
  INVOICES: 'invoices',
  PLANS: 'plans',
  ADDONS: 'addons',
  PLAN_CHANGES: 'planChanges',
  MESSAGES: 'messages',
  THREADS: 'threads',
  NOTIFICATIONS: 'notifications',
  AUDIT_LOGS: 'auditLogs',
} as const;