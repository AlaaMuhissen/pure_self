/**
 * admin.spec.ts — e2e
 *
 * The admin community area: who can open it, filtering members, a member's
 * details, and the analytics tab.
 */
import { expect, test } from '@playwright/test';
import { as } from './support/scenario';

test.describe('access', () => {
  test('signed-out visitors never see the staff screens', async ({ page }) => {
    await as(page, 'visitor');
    await page.goto('/admin/community');
    await expect(page.getByText('سجّلي الدخول بحساب الإدارة لفتح هذه الصفحة.')).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'أقسام المجتمع' })).toHaveCount(0);
  });

  test('members are turned away', async ({ page }) => {
    await as(page, 'active');
    await page.goto('/admin/community');
    await expect(page.getByText('هذه الصفحة للإدارة فقط.')).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'أقسام المجتمع' })).toHaveCount(0);
  });

  test('specialists only get the content tabs', async ({ page }) => {
    await as(page, 'specialist');
    await page.goto('/admin/community');
    const tabs = page.getByRole('tablist', { name: 'أقسام المجتمع' }).getByRole('tab');
    await expect(tabs).toHaveText(['المحتوى', 'الفيديوهات']);
  });
});

test.describe('admin', () => {
  test.beforeEach(async ({ page }) => {
    await as(page, 'admin');
  });

  test('filters members by status', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await expect(page.getByRole('button', { name: /ريم سالم/ })).toBeVisible();
    await page.getByRole('tab', { name: 'منتهية', exact: true }).click();
    await expect(page).toHaveURL(/status=expired/);
    await expect(page.getByRole('button', { name: /دانة علي/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /ريم سالم/ })).toHaveCount(0);
  });

  test("opens a member's payments and periods", async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /دانة علي/ }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('dana@mail.com')).toBeVisible();
    await expect(panel.getByText('الدفعات')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'تسجيل دفعة' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
  });

  test('analytics: charts, keyboard readout and table view', async ({ page }) => {
    await page.goto('/admin/community?tab=analytics');
    const chart = page.getByRole('img', { name: 'المشتركات عبر الزمن' });
    await expect(chart).toBeVisible();
    await chart.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('status')).toBeVisible();
    await page.getByRole('button', { name: 'عرض كجدول' }).click();
    await expect(page.getByRole('table').first()).toBeVisible();
  });
});
