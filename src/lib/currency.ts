/**
 * currency.ts — src/lib
 *
 * One place for currency codes and their Arabic labels, so every page shows
 * prices the same way. Content items store their own currency code; specialist
 * session prices have no currency column and use DEFAULT_CURRENCY.
 */

export const DEFAULT_CURRENCY = 'JD';

export const CURRENCIES: { code: string; label: string }[] = [
  { code: 'JD',  label: 'دينار' },
  { code: 'ILS', label: 'شيكل' },
  { code: 'SAR', label: 'ريال' },
  { code: 'USD', label: 'دولار' },
  { code: 'EUR', label: 'يورو' },
];

/** Older rows used free-text values such as "dollar"; map them too. */
const LEGACY: Record<string, string> = { dollar: 'USD', 'دولار': 'USD' };

export function normalizeCurrency(code: string | null | undefined): string {
  if (!code) return DEFAULT_CURRENCY;
  return LEGACY[code] ?? code;
}

export function currencyLabel(code: string | null | undefined): string {
  const c = normalizeCurrency(code);
  return CURRENCIES.find(x => x.code === c)?.label ?? c;
}

/** "25 دينار" (drops ".00" on whole numbers) */
export function formatPrice(price: number | string | null | undefined, code?: string | null): string {
  const n = price == null ? 0 : Number(price);
  const amount = Number.isFinite(n) ? (Number.isInteger(n) ? String(n) : n.toFixed(2)) : '0';
  return `${amount} ${currencyLabel(code)}`;
}
