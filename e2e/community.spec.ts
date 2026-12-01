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
    await expect(page.getByRole('heading', { name: 'مجتمع أنا' })).toBeVisible();
    await expect(page.getByText('30 دولار')).toBeVisible();
    await expect(page.getByRole('button', { name: 'سجّلي الدخول للانضمام' })).toBeVisible();
  });
});

test.describe('signed in, not a member', () => {
  test('must accept the terms before joining, then the request is sent', async ({ page }) => {
    await as(page, 'none');
    await page.goto('/community');
    const join = page.getByRole('button', { name: 'انضمي الآن عبر واتساب' });
    await expect(join).toBeDisabled();
    await page.getByRole('checkbox').check();
    await expect(join).toBeEnabled();

    const popup = page.waitForEvent('popup').catch(() => null);
    await join.click();
    await popup;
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
    await post.getByRole('button', { name: /إعجاب/ }).click();
    await expect.poll(async () =>
      (await apiCalls(page)).some(c => c.method === 'POST' && /\/community\/posts\/[^/]+\/like$/.test(c.path)),
    ).toBe(true);
    await expect(post.getByRole('button', { name: /3 إعجاب/ })).toBeVisible();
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
    await expect(page.getByRole('button', { name: 'جدّدي الاشتراك عبر واتساب' })).toBeVisible();
  });
});
