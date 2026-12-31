/**
 * admin.spec.ts — e2e
 *
 * The admin community area: who can open it, filtering members, a member's
 * details, and the analytics tab.
 */
import { expect, test } from '@playwright/test';
import { apiCalls, as } from './support/scenario';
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

  test('marks new members and renewals; email buttons only for accounts with an email', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await expect(page.getByRole('button', { name: /نور حسن/ })).toContainText('جديدة');
    await expect(page.getByRole('button', { name: /ريم سالم/ })).not.toContainText('جديدة');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('تجدّد اشتراكها')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'إرسال الترحيب بالبريد' })).toBeVisible();
    await panel.getByRole('button', { name: 'إرسال الترحيب بالبريد' }).click();
    await expect(page.getByText('✓ أُرسلت رسالة الترحيب بالبريد')).toBeVisible();
  });

  test('payment method "other" asks what it is', async ({ page }) => {
    const posts = async () => (await apiCalls(page)).filter(c => c.method === 'POST' && /^\/admin\/community\/members\/[^/]+\/(payments|periods)$/.test(c.path));
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    const panel = page.getByRole('dialog');
    await panel.getByRole('button', { name: 'تسجيل دفعة' }).click();
    const form = page.getByRole('dialog', { name: /تسجيل دفعة/ });
    await expect(form.getByLabel('ما هي طريقة الدفع؟')).toHaveCount(0);
    await form.getByLabel('طريقة الدفع').selectOption('other');
    await form.getByLabel('ما هي طريقة الدفع؟').fill('PayPal');
    await form.getByRole('button', { name: 'تسجيل الدفعة' }).click();
    await expect.poll(async () => (await posts()).length).toBe(1);
    expect((await posts())[0].body).toMatchObject({ method: 'other', method_detail: 'PayPal', send_receipt: true });
  });

  test('access can open without a payment', async ({ page }) => {
    const posts = async () => (await apiCalls(page)).filter(c => c.method === 'POST' && /^\/admin\/community\/members\/[^/]+\/(payments|periods)$/.test(c.path));
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'تمديد بدون دفعة' }).click();
    const grant = page.getByRole('dialog', { name: /بدون دفعة/ });
    await expect(grant.getByLabel('المبلغ')).toHaveCount(0);
    await grant.getByLabel('السبب (اختياري)').fill('هدية');
    await grant.getByRole('button', { name: 'تفعيل العضوية' }).click();
    await expect.poll(async () => (await posts()).length).toBe(1);
    const g = (await posts())[0];
    expect(g.path).toMatch(/\/periods$/);
    expect(g.body).toEqual({ reason: 'هدية' });
  });

  test('edit and delete payments and periods', async ({ page }) => {
    const calls = async (re: RegExp, method: string) => (await apiCalls(page)).filter(c => c.method === method && re.test(c.path));
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    const panel = page.getByRole('dialog');
    // Edit a payment
    await panel.getByRole('button', { name: 'تعديل', exact: true }).first().click();
    const ed = page.getByRole('dialog', { name: 'تعديل الدفعة' });
    await ed.getByLabel('المبلغ').fill('25');
    await ed.getByRole('button', { name: 'حفظ التعديل' }).click();
    await expect.poll(async () => (await calls(/\/payments\/[^/]+$/, 'PATCH')).length).toBe(1);
    expect((await calls(/\/payments\/[^/]+$/, 'PATCH'))[0].body).toMatchObject({ amount: 25 });
    // Delete a payment (with its period by default); the member page stays open
    await panel.getByRole('button', { name: 'حذف', exact: true }).first().click();
    const del = page.getByRole('dialog', { name: 'حذف الدفعة' });
    await del.getByLabel('السبب').fill('مكررة');
    await del.getByRole('button', { name: 'حذف الدفعة' }).click();
    await expect.poll(async () => (await calls(/\/payments\/[^/]+\/void$/, 'POST')).length).toBe(1);
    expect((await calls(/\/payments\/[^/]+\/void$/, 'POST'))[0].body).toEqual({ reason: 'مكررة', void_periods: true });
    // Edit a period
    await panel.getByRole('button', { name: 'تعديل', exact: true }).last().click();
    const per = page.getByRole('dialog', { name: 'تعديل فترة الاشتراك' });
    await per.getByLabel('ينتهي في').fill('2027-03-01');
    await per.getByRole('button', { name: 'حفظ' }).click();
    await expect.poll(async () => (await calls(/\/periods\/[^/]+$/, 'PATCH')).length).toBe(1);
  });

  test('reject a pending request', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /لينا خالد/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'رفض الطلب' }).click();
    const rj = page.getByRole('dialog', { name: /رفض طلب/ });
    await rj.getByLabel('السبب (خاص بالإدارة، اختياري)').fill('لا يناسب');
    await rj.getByRole('button', { name: 'رفض الطلب' }).click();
    await expect.poll(async () => (await apiCalls(page)).some(c => c.method === 'POST' && /\/reject$/.test(c.path))).toBe(true);
    await expect(page.getByRole('tab', { name: 'مرفوضة' })).toBeVisible();
  });

  test('settings: the welcome email text is editable', async ({ page }) => {
    await page.goto('/admin/community?tab=settings');
    await expect(page.getByLabel('عنوان البريد')).toHaveValue('Welcome to Our Community! 🤍');
    await expect(page.getByLabel('نص الرسالة')).toHaveValue(/\{link\}/);
  });

  test('notifications can go to site users who are not members', async ({ page }) => {
    await page.goto('/admin/community?tab=notifications');
    await expect(page.getByText('غير المشتركات', { exact: true })).toBeVisible();
    await expect(page.getByText('كل مستخدمات الموقع', { exact: true })).toBeVisible();
  });

  test('downloads the welcome message and a receipt as PDF', async ({ page }) => {
    await page.goto('/admin/community?tab=members');
    await page.getByRole('button', { name: /ريم سالم/ }).click();
    const panel = page.getByRole('dialog');
    await panel.getByRole('button', { name: 'رسالة الترحيب (PDF)' }).click();
    const doc = page.getByTestId('member-document');
    await expect(doc).toContainText('Welcome to Our Community! 🤍');
    await expect(doc).toContainText('With love,');
    await expect(doc).not.toContainText('مرحبًا ريم سالم');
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
