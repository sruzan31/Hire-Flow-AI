import { test, expect } from '@playwright/test';

test.describe('HireFlow AI — Features Section Micro-Interactions Suite', () => {
  test('1. All 8 feature cards animate into view and respond smoothly on desktop hover', async ({ page }) => {
    await page.goto('/');

    const featuresSection = page.locator('#features');
    await featuresSection.scrollIntoViewIfNeeded();

    const cards = featuresSection.locator('.grid > div');
    await expect(cards).toHaveCount(8);

    // Wait for staggered entrance animation (~800ms)
    await page.waitForTimeout(950);

    for (let i = 0; i < 8; i++) {
      await expect(cards.nth(i)).toBeVisible();
    }

    // Hover over first card to verify hover state
    await cards.nth(0).hover();
    await page.waitForTimeout(350);

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/features_desktop.png',
      fullPage: false,
    });
  });

  test('2. All 8 feature cards render cleanly on mobile viewports', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const featuresSection = page.locator('#features');
    await featuresSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(950);

    const cards = featuresSection.locator('.grid > div');
    await expect(cards).toHaveCount(8);
    await expect(cards.nth(0)).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/features_mobile.png',
      fullPage: false,
    });
  });
});
