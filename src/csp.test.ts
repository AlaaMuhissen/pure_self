import { describe, expect, it } from 'vitest';
import { buildCsp, clerkFrontendApi } from '../csp';

const key = (host: string, kind = 'live') => `pk_${kind}_${Buffer.from(`${host}$`).toString('base64')}`;

describe('clerkFrontendApi', () => {
  it('reads the Clerk host from a publishable key', () => {
    expect(clerkFrontendApi(key('clerk.lubnaspace.com'))).toBe('https://clerk.lubnaspace.com');
    expect(clerkFrontendApi(key('nice-cat-12.clerk.accounts.dev', 'test'))).toBe('https://nice-cat-12.clerk.accounts.dev');
  });
  it('refuses anything else', () => {
    expect(clerkFrontendApi(undefined)).toBeNull();
    expect(clerkFrontendApi('pk_test_e2e')).toBeNull();
    expect(clerkFrontendApi(`pk_live_${Buffer.from('evil.com/x" onload=$').toString('base64')}`)).toBeNull();
  });
});

describe('buildCsp', () => {
  const csp = buildCsp({ clerkKey: key('clerk.lubnaspace.com'), apiUrl: 'https://pure-self-backend.onrender.com/api' })!;
  const get = (d: string) => csp.split('; ').find(x => x.startsWith(`${d} `)) ?? '';

  it('allows scripts only from the site, Clerk and its captcha', () => {
    expect(get('script-src')).toBe("script-src 'self' blob: https://clerk.lubnaspace.com https://challenges.cloudflare.com");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(get('script-src')).not.toContain("'unsafe-inline'");
  });
  it('lets the page reach the backend, Clerk and uploads', () => {
    expect(get('connect-src')).toContain('https://pure-self-backend.onrender.com');
    expect(get('connect-src')).toContain('https://clerk.lubnaspace.com');
    expect(get('connect-src')).toContain('https://video.bunnycdn.com');
  });
  it('allows the Bunny player frame and blocks plugins', () => {
    expect(get('frame-src')).toContain('https://iframe.mediadelivery.net');
    expect(get('object-src')).toBe("object-src 'none'");
  });
  it('allows the app fallback backend when VITE_API_BASE_URL is not set', () => {
    expect(buildCsp({ clerkKey: key('clerk.lubnaspace.com') })).toContain('connect-src \'self\' http://localhost:8080');
  });
  it('adds nothing when the Clerk host is unknown', () => {
    expect(buildCsp({ clerkKey: 'pk_test_e2e' })).toBeNull();
  });
});
