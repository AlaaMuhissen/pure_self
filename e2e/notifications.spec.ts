/**
 * notifications.spec.ts — e2e
 *
 * The bell's unread count, the notifications page, and marking all as read.
 */
import { expect, test } from '@playwright/test';
import { apiCalls, as } from './support/scenario';

test('the bell shows the unread count and clears it after "mark all read"', async ({ page, isMobile }) => {
  await as(page, 'active');
  await page.goto('/community');
  const bell = page.getByRole('button', { name: 'التنبيهات: 4 غير مقروءة' }).filter({ visible: true }).first();
  await expect(bell).toBeVisible();
  await bell.click();
  await expect(page).toHaveURL(/\/community\/notifications$/);
  await expect(page.getByRole('heading', { name: 'التنبيهات', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'تحديد الكل كمقروء' }).click();
  await expect.poll(async () => (await apiCalls(page)).some(c => c.method === 'POST' && c.path === '/community/notifications/read')).toBe(true);

  // The floating bell hides on this page on phones; the top bar bell is desktop only
  if (!isMobile) await expect(page.getByRole('button', { name: 'التنبيهات', exact: true }).first()).toBeVisible();
});

test('both bells share one request for the unread count', async ({ page }) => {
  await as(page, 'active');
  await page.goto('/community');
  await expect(page.getByRole('heading', { name: 'عضويتي' })).toBeVisible();
  await page.waitForTimeout(500);
  const unread = (await apiCalls(page)).filter(c => c.path === '/community/notifications/unread');
  // React StrictMode runs effects twice in development; production asks once
  expect(unread.length).toBeLessThanOrEqual(2);
});
