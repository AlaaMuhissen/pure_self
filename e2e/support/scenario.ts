/**
 * scenario.ts — e2e/support
 *
 * Signs the page in as a test user before it loads (see clerk-mock and
 * api-mock): visitor | none | pending | active | expiring | expired |
 * suspended | admin | specialist.
 */
import type { Page } from '@playwright/test';

export async function as(page: Page, scenario: string) {
  await page.addInitScript(s => localStorage.setItem('e2e-scenario', s), scenario);
}

/** API calls the page made, recorded by api-mock. */
export function apiCalls(page: Page) {
  return page.evaluate(() => window.__apiCalls);
}
