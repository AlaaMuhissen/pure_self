/**
 * scenario.ts — e2e/support
 *
 * Signs the page in as a test user before it loads (see clerk-mock and
 * api-mock): visitor | none | pending | active | expiring | expired |
 * suspended | admin | specialist.
 */
import type { Page } from '@playwright/test';

export async function as(page: Page, scenario: string) {
  await page.addInitScript(s => {
    localStorage.setItem('e2e-scenario', s);
    // Anything the Content Security Policy blocks (see csp.ts)
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', e =>
      (window as unknown as { __csp: string[] }).__csp.push(`${e.effectiveDirective} ${e.blockedURI}`),
    );
  }, scenario);
}

/** What the Content Security Policy blocked on this page so far. */
export function cspViolations(page: Page) {
  return page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
}

/** API calls the page made, recorded by api-mock. */
export function apiCalls(page: Page) {
  return page.evaluate(() => window.__apiCalls);
}
