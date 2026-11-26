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

    // Candidate profile cards visible in desktop Talent Radar
    const desktopRadar = page.locator('div.hidden.md\\:block', { hasText: 'Talent Core' }).first();
    const elenaCard = desktopRadar.locator('div.cursor-pointer', { hasText: 'Elena Vance' }).first();
    await expect(elenaCard).toBeVisible();
    await expect(desktopRadar.locator('div.cursor-pointer', { hasText: 'Marcus Chen' }).first()).toBeVisible();
    await expect(desktopRadar.locator('div.cursor-pointer', { hasText: 'Sophia Lindqvist' }).first()).toBeVisible();
    await expect(desktopRadar.locator('div.cursor-pointer', { hasText: 'Aria Patel' }).first()).toBeVisible();

    // Hover interaction reveals expanded prompt (force: true needed while card is in infinite float animation; hovering pauses the float)
    await elenaCard.hover({ force: true });
    await expect(desktopRadar.getByText('Click to inspect').first()).toBeVisible();

    // Click interaction opens detailed preview drawer (force: true needed while Framer Motion float/scale transition settles)
    await elenaCard.click({ force: true });
    const matchBreakdown = page.getByText('Illustrative Match Breakdown').first();
    await expect(matchBreakdown).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/talent_radar_desktop.png',
      fullPage: false,
    });

    // Close preview drawer
    const closeButton = page.getByRole('button', { name: 'Close candidate preview' });
    await expect(closeButton).toBeVisible();
    await closeButton.click();
    await expect(page.getByText('Illustrative Match Breakdown')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });

  test('2. Talent Intelligence Studio hero and Talent Radar render cleanly on mobile', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.locator('h1:has-text("Find people.")')).toBeVisible();
    await expect(page.getByText('Talent Core Discovery').first()).toBeVisible();

    // Tap candidate on mobile
    const mobileElenaCard = page.locator('button', { hasText: 'Elena Vance' }).first();
    await expect(mobileElenaCard).toBeVisible();
    await mobileElenaCard.click();
    await expect(page.getByText('Illustrative Match Breakdown').first()).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/talent_radar_mobile.png',
      fullPage: false,
    });

    expect(consoleErrors).toEqual([]);
  });
});
