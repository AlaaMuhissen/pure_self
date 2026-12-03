/**
 * accessibility.spec.ts — e2e
 *
 * axe-core (WCAG 2 A and AA) on the main community pages, member and admin.
 * The video player iframe is third-party (Bunny) and left out.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { as } from './support/scenario';
import fx from './fixtures/community.json' with { type: 'json' };

const pages: [string, string][] = [
  ['visitor', '/community'],
  ['active', '/community'],
  ['expired', '/community'],
  ['active', `/community/posts/${fx.p2}`],
  ['active', `/community/videos/${fx.firstVideo}`],
  ['active', '/community/notifications'],
  ['active', '/community?view=events'],
  ['specialist', '/community?view=events&event=ev-next'],
  ['expired', '/community?view=events'],
  ['admin', '/admin/community?tab=overview'],
  ['admin', '/admin/community?tab=members'],
  ['admin', '/admin/community?tab=analytics'],
  ['admin', '/admin/community?tab=settings'],
];

for (const [scenario, path] of pages) {
  test(`${scenario} ${path} has no WCAG A/AA violations`, async ({ page }) => {
    await as(page, scenario);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400); // entrance animations settle
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .exclude('iframe')
      .analyze();
    const summary = results.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')}`);
    expect(summary).toEqual([]);
  });
}
