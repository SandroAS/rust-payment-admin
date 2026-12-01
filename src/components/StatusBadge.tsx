import { humanize } from '@/lib/format';

const TONE: Record<string, string> = {
  // success
  paid: 'badge-green',
  succeeded: 'badge-green',
  approved: 'badge-green',
  completed: 'badge-green',
  active: 'badge-green',
  // in-flight
  pending: 'badge-amber',
  processing: 'badge-amber',
  running: 'badge-amber',
  requires_confirmation: 'badge-blue',
  partially_refunded: 'badge-blue',
  // terminal / negative
  refunded: 'badge-slate',
  canceled: 'badge-slate',
  archived: 'badge-slate',
  inactive: 'badge-slate',
  failed: 'badge-red',
  rejected: 'badge-red',
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${TONE[status] ?? 'badge-slate'}`}>{humanize(status)}</span>;
}
