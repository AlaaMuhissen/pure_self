/**
 * admin.spec.ts — e2e
 *
 * The admin community area: who can open it, filtering members, a member's
 * details, and the analytics tab.
 */
import { expect, test } from '@playwright/test';
import { as } from './support/scenario';
import { readFileSync } from 'node:fs';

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

  test('adds a member by picking an account; accounts without email are marked', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: '+ إضافة عضوة' }).click();
    const dialog = page.getByRole('dialog', { name: 'إضافة عضوة' });
    const hala = dialog.getByRole('option', { name: /هالة/ });
    await expect(hala).toContainText('بدون بريد');
    await expect(dialog.getByRole('option', { name: /سلمى/ })).not.toContainText('بدون بريد');
    await dialog.getByLabel('ابحثي عن حسابها').fill('hala');
    await expect(dialog.getByRole('option')).toHaveCount(1);
    await hala.click();
    await expect(hala).toHaveAttribute('aria-selected', 'true');
    await expect(dialog.getByText(/فلن تصلها رسالة الترحيب/)).toBeVisible();
    await dialog.getByRole('button', { name: 'إضافة هالة' }).click();
    await expect(page.getByRole('dialog').getByText('reem@mail.com')).toBeVisible();
  });

  test('downloads the welcome message and a receipt as PDF', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    const panel = page.getByRole('dialog');
    await panel.getByRole('button', { name: 'رسالة الترحيب (PDF)' }).click();
    const doc = page.getByTestId('member-document');
    await expect(doc).toContainText('أهلًا بكِ في المجتمع');
    let dl = page.waitForEvent('download');
    await page.getByRole('button', { name: 'تنزيل PDF' }).click();
    let file = await dl;
    expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    const bytes = readFileSync(await file.path());
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
    await page.getByRole('dialog', { name: 'رسالة الترحيب' }).getByText('إغلاق', { exact: true }).click();

    await panel.getByRole('button', { name: 'PDF', exact: true }).first().click();
    await expect(doc).toContainText('LS-000012');
    await expect(doc).toContainText('30 USD');
    dl = page.waitForEvent('download');
    await page.getByRole('button', { name: 'تنزيل PDF' }).click();
    file = await dl;
    expect(file.suggestedFilename()).toContain('.pdf');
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
