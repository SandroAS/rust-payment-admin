/**
 * Money helpers. The API speaks integer cents only; floats never touch amounts.
 */
const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string) {
  let fmt = formatters.get(currency);
  if (!fmt) {
    fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency });
    formatters.set(currency, fmt);
  }
  return fmt;
}

/** 19990 -> "R$ 199,90" (pt-BR, with the non-breaking space Intl emits). */
export function formatMoney(cents: number, currency = 'BRL'): string {
  return formatter(currency).format(cents / 100);
}

/** 19990 -> "199,90" (value suitable for prefilling a BRL input). */
export function centsToInput(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  const reais = Math.floor(abs / 100);
  const centavos = String(abs % 100).padStart(2, '0');
  return `${sign}${reais},${centavos}`;
}

/**
 * Parses a BRL amount typed by a human into integer cents, without floating point.
 * Accepts "199,90", "199.90", "1.234,56", "1234", "R$ 1.234,5".
 * Returns null for anything ambiguous or malformed (letters, >2 decimals, negatives).
 */
export function parseBrlToCents(input: string): number | null {
  const raw = input.replace(/R\$/gi, '').replace(/[\s\u00a0]/g, '');
  if (!raw) return null;

  let integerPart: string;
  let decimalPart = '';

  if (raw.includes(',')) {
    // pt-BR: "." groups thousands, "," is the decimal separator
    const [int, dec, ...rest] = raw.split(',');
    if (rest.length > 0 || int === undefined) return null;
    if (int.includes('.') && !/^\d{1,3}(\.\d{3})+$/.test(int)) return null;
    integerPart = int.replace(/\./g, '');
    decimalPart = dec ?? '';
  } else if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    // "1.234" / "1.234.567" -> thousands groups
    integerPart = raw.replace(/\./g, '');
  } else {
    const [int, dec, ...rest] = raw.split('.');
    if (rest.length > 0 || int === undefined) return null;
    integerPart = int;
    decimalPart = dec ?? '';
  }

  if (integerPart === '') integerPart = '0';
  if (!/^\d+$/.test(integerPart) || !/^\d{0,2}$/.test(decimalPart)) return null;

  const cents = Number(integerPart) * 100 + Number(decimalPart.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}
