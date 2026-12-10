import usersData from '../data/users.json';

const USER_NAME_BY_ID = new Map<string, string>(
  (usersData as Array<{ id: string; name: string }>).map((u) => [u.id, u.name])
);

export function resolveUserName(
  userId?: string | null,
  explicitName?: string | null
): string {
  if (explicitName && explicitName.trim() && explicitName !== userId) {
    return explicitName;
  }
  if (!userId) return 'Unknown user';
  return USER_NAME_BY_ID.get(userId) || userId;
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  freeze: 'Cycle frozen',
  unfreeze: 'Cycle unfrozen',
  lock: 'Cycle locked',
  'action_run:cashup': 'Cashup run started',
  'action_done:cashup': 'Cashup run completed',
  'action_run:integrations': 'Integrations run started',
  'action_done:integrations': 'Integrations run completed',
  'action_run:snapshot': 'Snapshot started',
  'action_done:snapshot': 'Snapshot taken',
  readiness_override_set: 'Readiness check overridden',
  readiness_override_removed: 'Readiness override removed',
};

export function formatAuditAction(action: string): string {
  if (!action) return 'Unknown action';
  if (AUDIT_ACTION_LABELS[action]) {
    return AUDIT_ACTION_LABELS[action];
  }
  const cleaned = action.replace(/[:_]+/g, ' ').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
