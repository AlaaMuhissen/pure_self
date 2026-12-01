import { afterEach, describe, expect, it, vi } from 'vitest';
import { keyToBytes, pushSupport } from './push';

describe('keyToBytes', () => {
  it('decodes URL-safe base64 without padding (the VAPID key format)', () => {
    // "hello?>" in base64 is aGVsbG8/Pg== ; URL-safe and unpadded: aGVsbG8_Pg
    expect(Array.from(keyToBytes('aGVsbG8_Pg'))).toEqual([104, 101, 108, 108, 111, 63, 62]);
  });

  it('decodes a real 65-byte VAPID public key', () => {
    const key = 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM';
    const bytes = keyToBytes(key);
    expect(bytes.length).toBe(65);
    expect(bytes[0]).toBe(4); // uncompressed P-256 point
  });
});

describe('pushSupport', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks iPhone users to add the site to the home screen first', () => {
    vi.stubGlobal('navigator', { ...navigator, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    expect(pushSupport()).toBe('ios-needs-install');
  });

  it('reports unsupported browsers', () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' });
    expect(pushSupport()).toBe('unsupported');
  });
});
