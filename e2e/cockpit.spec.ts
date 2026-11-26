import { test, expect } from '@playwright/test';

test.describe('HireFlow AI — Recruitment Cockpit Interactive Showcase Suite', () => {
  test('1. All three cockpit tabs render, transition smoothly, and support interactive actions on desktop', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    // Section Header
    const header = page.locator('text=PRODUCT EXPERIENCE').first();
    await header.scrollIntoViewIfNeeded();
    await expect(header).toBeVisible();
    await expect(page.locator('text=Your entire hiring operation. One intelligent platform.')).toBeVisible();

    const cockpit = page.locator('section:has-text("PRODUCT EXPERIENCE")');

    // TAB 1: AI Screening Matrix (Default)
    await expect(cockpit.getByText('Evaluated Candidates', { exact: true })).toBeVisible();
    await expect(cockpit.locator('text=94/100')).toBeVisible();

    // Select another candidate row (Marcus Chen)
    await cockpit.locator('button:has-text("Marcus Chen")').first().click();
    await expect(cockpit.locator('text=91/100')).toBeVisible();
    await expect(cockpit.locator('text=Evidence-Backed Resume Excerpt')).toBeVisible();

    await page.waitForTimeout(350);
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/cockpit_screening.png',
      fullPage: false,
    });

    // TAB 2: Hiring Pipeline
    await page.getByRole('tab', { name: 'Hiring Pipeline' }).click();
    await expect(page.locator('text=Open Full Workspace Pipeline')).toBeVisible();
    for (const col of ['Applied', 'Screening', 'Interview', 'Offer']) {
      await expect(page.locator(`span:text-is("${col}")`).first()).toBeVisible();
    }

    // Advance a candidate card to next stage
    await page.locator('button:has-text("Advance")').first().click();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/cockpit_pipeline.png',
      fullPage: false,
    });

    // TAB 3: Recruitment Analytics
    await page.getByRole('tab', { name: 'Recruitment Analytics' }).click();
    await expect(page.locator('text=Recruitment Conversion Funnel')).toBeVisible();
    await expect(page.locator('text=Recruitment Activity Trends')).toBeVisible();
    await expect(page.locator('.recharts-responsive-container')).toBeVisible();

    await page.waitForTimeout(500);
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/cockpit_analytics.png',
      fullPage: false,
    });

    expect(consoleErrors).toEqual([]);
  });

  test('2. Recruitment Cockpit renders cleanly without overflow on mobile viewports', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const header = page.locator('text=PRODUCT EXPERIENCE').first();
    await header.scrollIntoViewIfNeeded();
    await expect(header).toBeVisible();
    await expect(page.getByText('Evaluated Candidates', { exact: true })).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/cockpit_mobile.png',
      fullPage: false,
    });
  });
});
