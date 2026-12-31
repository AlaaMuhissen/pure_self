/**
 * community.spec.ts — e2e
 *
 * The paid community from each kind of visitor's side: signed out, signed in
 * without a membership, active, and expired.
 */
import { expect, test } from '@playwright/test';
import { apiCalls, as } from './support/scenario';
import fx from './fixtures/community.json' with { type: 'json' };

test.describe('signed out', () => {
  test('sees the price and is asked to sign in to join', async ({ page }) => {
    await as(page, 'visitor');
    await page.goto('/community');
    await expect(page.getByRole('heading', { name: 'المجتمع', exact: true })).toBeVisible();
    await expect(page.getByText('30 دولار')).toBeVisible();
    await expect(page.getByRole('button', { name: 'سجّلي الدخول للانضمام' })).toBeVisible();
  });
});

test.describe('signed in, not a member', () => {
  test('must accept the terms before joining, then the request is sent', async ({ page }) => {
    await as(page, 'none');
    await page.goto('/community');
    await page.context().route('https://wa.me/**', r => r.fulfill({ body: 'whatsapp' }));
    await expect(page.getByRole('button', { name: 'انضمي الآن عبر واتساب' })).toBeDisabled();
    await page.getByRole('checkbox').check();

    // A plain link to WhatsApp: the tap opens it, nothing for a phone to block
    const join = page.getByRole('link', { name: 'انضمي الآن عبر واتساب' });
    await expect(join).toHaveAttribute('href', /^https:\/\/wa\.me\/962791234567\?text=/);
    await expect(join).toHaveAttribute('target', '_blank');
    const popup = page.waitForEvent('popup');
    await join.click();
    expect((await popup).url()).toContain('https://wa.me/962791234567');
    await expect.poll(async () => (await apiCalls(page)).some(c => c.method === 'POST' && c.path === '/community/join')).toBe(true);
    const call = (await apiCalls(page)).find(c => c.path === '/community/join');
    expect(call?.body).toMatchObject({ accept_terms: true });
  });
});

test.describe('active member', () => {
  test.beforeEach(async ({ page }) => {
    await as(page, 'active');
  });

  test('sees her membership and the feed', async ({ page }) => {
    await page.goto('/community');
    await expect(page.getByRole('heading', { name: 'عضويتي' })).toBeVisible();
    await expect(page.getByText('فعّالة').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'سؤال الأسبوع' })).toBeVisible();
  });

  test('likes a post', async ({ page }) => {
    await page.goto('/community');
    const post = page.locator('article').filter({ hasText: 'سؤال الأسبوع' });
    await post.getByRole('button', { name: /^(\d+ )?إعجاب$/ }).click();
    await expect.poll(async () =>
      (await apiCalls(page)).some(c => c.method === 'POST' && /\/community\/posts\/[^/]+\/like$/.test(c.path)),
    ).toBe(true);
    await expect(post.getByRole('button', { name: /3 إعجاب/ })).toBeVisible();
  });

  test('shows the first comments under a post, and each one can be liked', async ({ page }) => {
    await page.goto('/community');
    const post = page.locator('article').filter({ hasText: 'تمرين تنفس لخمس دقائق قبل النوم' });
    const preview = post.getByRole('group', { name: 'أول التعليقات' });
    await expect(preview.getByText('جربته أمس ونمت أسرع بكثير', { exact: false })).toBeVisible();
    await expect(preview.getByRole('button', { name: /^إعجاب بتعليق/ })).toHaveCount(3);
    await preview.getByRole('button', { name: 'إعجاب بتعليق ريم سالم' }).click();
    await expect.poll(async () =>
      (await apiCalls(page)).some(c => c.method === 'POST' && /\/community\/comments\/[^/]+\/like$/.test(c.path)),
    ).toBe(true);
    await expect(preview.getByRole('button', { name: 'إعجاب بتعليق ريم سالم' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('a double tap on a post likes it', async ({ page }) => {
    await page.goto('/community');
    const post = page.locator('article').filter({ hasText: 'سؤال الأسبوع' });
    await post.locator('[class*="prose"]').first().dblclick();
    await expect.poll(async () =>
      (await apiCalls(page)).some(c => c.method === 'POST' && /\/community\/posts\/[^/]+\/like$/.test(c.path)),
    ).toBe(true);
  });

  test('on a phone, the comments open in a sheet that closes again', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'the sheet is for phones; wide screens open the post page');
    await page.goto('/community');
    const post = page.locator('article').filter({ hasText: 'تمرين تنفس لخمس دقائق قبل النوم' });
    await post.getByRole('button', { name: '3 تعليق' }).click();
    const sheet = page.getByRole('dialog', { name: 'التعليقات' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('textbox', { name: 'اكتبي تعليقًا...' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\/community$/);
  });

  test('opens a post with its comments, and the comment box counts characters', async ({ page }) => {
    await page.goto(`/community/posts/${fx.p2}`);
    await expect(page.getByRole('heading', { name: 'تمرين تنفس لخمس دقائق قبل النوم' })).toBeVisible();
    await expect(page.getByText('📌 مثبّت')).toBeVisible();
    const box = page.getByRole('textbox').first();
    await box.fill('شكرًا');
    await expect(page.getByText('5/2000')).toBeVisible();
  });

  test('plays a video with her email as the watermark', async ({ page }) => {
    await page.goto(`/community/videos/${fx.firstVideo}`);
    await expect(page.locator('iframe')).toHaveAttribute('src', /e2e-player\.html/);
    await expect(page.getByText('reem@mail.com')).toBeVisible();
  });
});

test.describe('expired member', () => {
  test('keeps old posts, sees newer ones locked, and can renew', async ({ page }) => {
    await as(page, 'expired');
    await page.goto('/community');
    await expect(page.getByText('منتهية').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'مرحبًا بكنّ في مجتمع أنا' })).toBeVisible();
    await expect(page.getByText('متاح عند تجديد الاشتراك').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'جدّدي الاشتراك عبر واتساب' })).toHaveAttribute('href', /^https:\/\/wa\.me\//);
  });

  test('rejected request: contact the team on WhatsApp instead of joining', async ({ page }) => {
    await as(page, 'rejected');
    await page.goto('/community');
    await expect(page.getByText('لم يتم قبول طلب انضمامكِ حاليًا')).toBeVisible();
    await expect(page.getByRole('link', { name: 'انضمي الآن عبر واتساب' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'انضمي الآن عبر واتساب' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'تواصلي مع الفريق عبر واتساب' })).toHaveAttribute('href', /^https:\/\/wa\.me\/962791234567\?text=/);
  });
});
