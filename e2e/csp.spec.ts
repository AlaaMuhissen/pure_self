/**
 * csp.spec.ts — e2e
 *
 * The site runs under its Content Security Policy (csp.ts, added by
 * vite.e2e.config like in the real build). Each page here must load without
 * the browser blocking anything it needs.
 */
import { expect, test } from '@playwright/test';
import fx from './fixtures/community.json' with { type: 'json' };
import { as, cspViolations } from './support/scenario';

const pages: [string, string][] = [
  ['visitor', '/'],
  ['active', '/home'],
  ['active', '/community'],
  ['active', `/community/videos/${fx.firstVideo}`],
  ['active', '/community?view=events'],
  ['specialist', '/community?view=events'],
  ['admin', '/admin/community?tab=overview'],
  ['admin', '/admin/community?tab=analytics'],
];

test('the page has a Content Security Policy', async ({ page }) => {
  await as(page, 'visitor');
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain('frame-src https://iframe.mediadelivery.net');
});

for (const [scenario, path] of pages) {
  test(`${scenario} ${path} loads with nothing blocked`, async ({ page }) => {
    await as(page, scenario);
    await page.goto(path);
    await page.waitForLoadState('load');
    await page.waitForTimeout(1500);
    expect(await cspViolations(page)).toEqual([]);
  });
}
