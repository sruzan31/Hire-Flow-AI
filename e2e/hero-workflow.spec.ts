import { test, expect } from '@playwright/test';

test.describe('HireFlow AI — Talent Intelligence Studio Homepage Suite', () => {
  test('1. Editorial split hero and interactive Talent Radar render and respond cleanly on desktop', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    // Left Hero Editorial Copy & CTAs
    await expect(page.locator('text=INTELLIGENT TALENT DISCOVERY').first()).toBeVisible();
    await expect(page.locator('h1:has-text("Find people.")')).toBeVisible();
    await expect(page.locator('a[href="/register"] button:has-text("Explore Hire Flow AI")').first()).toBeVisible();
    await expect(page.locator('a[href="#how-it-works"] button:has-text("See How It Works")').first()).toBeVisible();

    // Right Talent Radar Visualization
    await expect(page.locator('text=Talent Radar').first()).toBeVisible();
    await expect(page.locator('text=Talent Core').first()).toBeVisible();
    await expect(page.locator('text=Illustrative Sample Profiles').first()).toBeVisible();

    // Candidate profile cards visible
    const elenaCard = page.locator('text=Elena Vance').first();
    await expect(elenaCard).toBeVisible();
    await expect(page.locator('text=Marcus Chen').first()).toBeVisible();
    await expect(page.locator('text=Sophia Lindqvist').first()).toBeVisible();
    await expect(page.locator('text=Aria Patel').first()).toBeVisible();

    // Hover interaction reveals expanded prompt (force: true for gently floating card)
    await elenaCard.hover({ force: true });
    await expect(page.locator('text=Click to inspect').first()).toBeVisible();

    // Click interaction opens detailed preview drawer
    await elenaCard.click({ force: true });
    await expect(page.locator('text=Illustrative Match Breakdown').first()).toBeVisible();
    await page.waitForTimeout(350);

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/talent_radar_desktop.png',
      fullPage: false,
    });

    // Close preview drawer
    await page.getByRole('button', { name: 'Close candidate preview' }).click();
    await expect(page.locator('text=Illustrative Match Breakdown')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });

  test('2. Talent Intelligence Studio hero and Talent Radar render cleanly on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.locator('h1:has-text("Find people.")')).toBeVisible();
    await expect(page.locator('text=Talent Core Discovery').first()).toBeVisible();

    // Tap candidate on mobile
    await page.locator('button:has-text("Elena Vance")').first().click();
    await expect(page.locator('text=Illustrative Match Breakdown').first()).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/talent_radar_mobile.png',
      fullPage: false,
    });
  });
});
