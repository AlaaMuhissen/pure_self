/**
 * events.spec.ts — e2e
 *
 * The community calendar: members see sessions with their meeting links,
 * links from emails open the right event, members without an active
 * subscription see a note, and staff add and cancel sessions.
 */
import { expect, test } from '@playwright/test';
import { apiCalls, as } from './support/scenario';

test.describe('member', () => {
  test.beforeEach(async ({ page }) => { await as(page, 'active'); });

  test('the next session shows on the community home, with a join button while it is live', async ({ page }) => {
    await page.goto('/community');
    const next = page.getByRole('region', { name: 'اللقاء القادم' });
    await expect(next.getByText('جلسة تأمل صباحية')).toBeVisible();
    await expect(next.getByText('مباشر الآن')).toBeVisible();
    await expect(next.getByRole('link', { name: /انضمي الآن/ })).toHaveAttribute('href', 'https://us02web.zoom.us/j/111');
    await next.getByRole('button', { name: 'التفاصيل في التقويم' }).click();
    await expect(page).toHaveURL(/view=events&event=ev-live/);
    await expect(page.getByRole('tab', { name: 'التقويم' })).toHaveAttribute('aria-selected', 'true');
  });

  test('the calendar lists sessions with their link and opens one from an email link', async ({ page }) => {
    await page.goto('/community?view=events');
    const cal = page.getByRole('region', { name: 'التقويم' });
    await expect(cal.getByRole('button', { name: /لقاء واحد|لقاءات/ }).first()).toBeVisible();
    await expect(cal.locator('#event-ev-live').getByRole('link', { name: /انضمي الآن/ })).toBeVisible();

    await page.goto('/community?view=events&event=ev-next');
    const card = page.locator('#event-ev-next');
    await expect(card.getByRole('heading', { name: 'لقاء الحدود الصحية' })).toBeVisible();
    await expect(card.getByRole('link', { name: /رابط اللقاء/ })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    await expect(card.getByText('Google Meet')).toBeVisible();
    await card.getByText('أضيفي إلى تقويمكِ').click();
    const g = await card.getByRole('link', { name: 'Google Calendar' }).getAttribute('href');
    expect(g).toContain('calendar.google.com');
    // A member cannot edit
    await expect(card.getByRole('button', { name: 'تعديل' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /لقاء جديد/ })).toHaveCount(0);
  });

  test('a cancelled session is marked and has no join link', async ({ page }) => {
    await page.goto('/community?view=events&event=ev-cancel');
    const card = page.locator('#event-ev-cancel');
    await expect(card.getByText('أُلغي')).toBeVisible();
    await expect(card.getByRole('link', { name: /رابط اللقاء|انضمي/ })).toHaveCount(0);
  });
});

test('without an active subscription the calendar shows a note', async ({ page }) => {
  await as(page, 'expired');
  await page.goto('/community?view=events');
  await expect(page.getByText('التقويم واللقاءات المباشرة متاحة للمشتركات باشتراك فعّال.')).toBeVisible();
});

test.describe('staff', () => {
  test.beforeEach(async ({ page }) => { await as(page, 'specialist'); });

  test('adds a session and members are emailed', async ({ page }) => {
    await page.goto('/community?view=events');
    await page.getByRole('button', { name: /لقاء جديد/ }).click();
    const sheet = page.getByRole('dialog', { name: 'لقاء جديد' });
    await sheet.getByLabel('العنوان').fill('دائرة الامتنان');
    await sheet.getByLabel(/رابط اللقاء/).fill('http://zoom.us/j/9');
    await sheet.getByRole('button', { name: 'إضافة اللقاء' }).click();
    await expect(sheet.getByRole('alert')).toContainText('https://');
    await sheet.getByLabel(/رابط اللقاء/).fill('https://zoom.us/j/999');
    await sheet.getByLabel(/التفاصيل/).fill('نكتب ثلاثة أشياء نشكر عليها.');
    await expect(sheet.getByLabel(/أرسلي بريدًا لكل العضوات/)).toBeChecked();
    await sheet.getByRole('button', { name: 'إضافة اللقاء' }).click();
    await expect(page.getByRole('status')).toContainText('سيصل بريد للعضوات');
    const post = (await apiCalls(page)).find(c => c.method === 'POST' && c.path === '/admin/community/events');
    expect(post?.body).toMatchObject({ title: 'دائرة الامتنان', meeting_url: 'https://zoom.us/j/999', notify: true });
    await expect(page.getByRole('heading', { name: 'دائرة الامتنان' })).toBeVisible();
  });

  test('cancels a session after confirming', async ({ page }) => {
    await page.goto('/community?view=events&event=ev-next');
    const card = page.locator('#event-ev-next');
    await card.getByRole('button', { name: 'إلغاء اللقاء' }).click();
    await expect(card.getByRole('alert')).toContainText('سيصل للعضوات بريد بالإلغاء');
    await card.getByRole('button', { name: 'نعم، ألغي اللقاء' }).click();
    await expect(page.getByRole('status')).toContainText('أُلغي اللقاء');
    expect((await apiCalls(page)).some(c => c.method === 'POST' && c.path === '/admin/community/events/ev-next/cancel')).toBe(true);
    await expect(card.getByText('أُلغي')).toBeVisible();
  });
});
