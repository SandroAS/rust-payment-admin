import { formatMoney } from '@/lib/money';

export function Money({ cents, currency = 'BRL' }: { cents: number; currency?: string }) {
  return <span className="tabular-nums">{formatMoney(cents, currency)}</span>;
}
