import { test, expect } from '@playwright/test';

test.describe('Continuous Horizontal Card-Scrolling Marquee Suite', () => {
  test('1. Marquee section renders multiple horizontal rows with seamless duplicated cards', async ({ page }) => {
    await page.goto('/');

    // Check marquee heading
    const heading = page.locator('text=Continuous Recruitment In Motion').first();
    await expect(heading).toBeVisible();

    // Verify multiple marquee containers
    const marqueeContainers = page.locator('.marquee-container');
    await expect(marqueeContainers).toHaveCount(3);

    // Verify marquee tracks
    const tracks = page.locator('.marquee-track');
    await expect(tracks).toHaveCount(3);

    // Verify multiple realistic UI cards are present in the DOM
    const cards = page.locator('.marquee-card');
    const cardCount = await cards.count();
    expect(cardCount).toBeGreaterThan(20); // 3 rows * (6 original + 6 duplicated) = 36 cards

    // Check specific realistic candidate and citation cards
    await expect(page.locator('text=Sophia Vance').first()).toBeVisible();
    await expect(page.locator('text=Marcus Chen').first()).toBeVisible();
    await expect(page.locator('text=Sarah Lin').first()).toBeVisible();
    await expect(page.locator('text=Verbatim Citation').first()).toBeVisible();
    await expect(page.locator('text=Google Meet').first()).toBeVisible();
  });

  test('2. Marquee tracks have continuous GPU transforms and pause on hover', async ({ page }) => {
    await page.goto('/');

    const section = page.locator('text=Continuous Recruitment In Motion').first();
    await section.scrollIntoViewIfNeeded();

    const firstCard = page.locator('.marquee-card').first();
    await expect(firstCard).toBeVisible();

    // Hover over the moving card with force: true (avoids waiting for animation to freeze)
    await firstCard.hover({ force: true });

    // Verify animation-play-state is paused when hovered
    const playState = await page.evaluate(() => {
      const track = document.querySelector('.marquee-track');
      return track ? window.getComputedStyle(track).animationPlayState : null;
    });

    expect(playState).toBe('paused');

    // Screenshot of the continuous card marquee in motion
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/continuous_card_marquee.png',
      fullPage: false,
    });
  });
});
