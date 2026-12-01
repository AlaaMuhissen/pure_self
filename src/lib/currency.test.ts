import { describe, expect, it } from 'vitest';
import { currencyLabel, formatPrice, normalizeCurrency } from './currency';

describe('currency', () => {
  it('maps codes to Arabic labels', () => {
    expect(currencyLabel('USD')).toBe('دولار');
    expect(currencyLabel('JD')).toBe('دينار');
    expect(currencyLabel('ILS')).toBe('شيكل');
  });

  it('falls back to the default currency when none is stored', () => {
    expect(normalizeCurrency(null)).toBe('JD');
    expect(normalizeCurrency(undefined)).toBe('JD');
    expect(formatPrice(25)).toBe('25 دينار');
  });

  it('maps legacy free-text values', () => {
    expect(normalizeCurrency('dollar')).toBe('USD');
    expect(normalizeCurrency('دولار')).toBe('USD');
  });

  it('keeps unknown codes as they are', () => {
    expect(currencyLabel('GBP')).toBe('GBP');
  });

  it('drops .00 on whole numbers and keeps two decimals otherwise', () => {
    expect(formatPrice(30, 'USD')).toBe('30 دولار');
    expect(formatPrice('30.00', 'USD')).toBe('30 دولار');
    expect(formatPrice(12.5, 'USD')).toBe('12.50 دولار');
  });

  it('never shows NaN', () => {
    expect(formatPrice('abc', 'USD')).toBe('0 دولار');
    expect(formatPrice(null, 'USD')).toBe('0 دولار');
  });
});
