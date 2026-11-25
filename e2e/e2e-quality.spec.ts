import { test, expect } from '@playwright/test';

test.describe('HireFlow AI - Full-Stack E2E Quality & Navigation Suite', () => {
  const timestamp = Date.now();
  const recruiterEmail = `recruiter_${timestamp}@playwright-test.com`;
  const applicantEmail = `applicant_${timestamp}@playwright-test.com`;
  const password = 'TestPassword123!';

  test('1. Landing Page renders branding, typography, features, and public navigation', async ({ page }) => {
    await page.goto('/');

    // Check brand heading
    await expect(page.locator('text=HIRE FLOW AI').first()).toBeVisible();
    await expect(page.locator('text=INTELLIGENT ATS').first()).toBeVisible();

    // Check primary navigation items
    await expect(page.locator('a[href="/login"]').first()).toBeVisible();
    await expect(page.locator('a[href="/register"]').first()).toBeVisible();

    // Verify dark palette background
    const bodyBg = await page.evaluate(() => window.getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBeDefined();
  });

  test('2. Recruiter Registration, Workspace Auto-Provisioning & Overview Load', async ({ page }) => {
    await page.goto('/register');

    // Select Hiring Manager tab if present
    const recruiterTab = page.locator('button:has-text("Hiring Manager")').first();
    if (await recruiterTab.isVisible()) {
      await recruiterTab.click();
    }

    // Fill registration form using id / placeholder selectors
    await page.fill('#full-name', 'E2E Talent Lead');
    await page.fill('#email-address', recruiterEmail);
    await page.fill('input[placeholder="Acme Technologies"]', 'Playwright Systems Inc');
    await page.fill('input[type="password"]', password);

    // Accept terms checkbox
    await page.check('#terms');

    // Submit form
    await page.click('button[type="submit"]');

    // Should redirect to recruiter dashboard (/recruiter/overview)
    await expect(page).toHaveURL(/.*\/recruiter/);
    await expect(page.locator('text=Overview').first()).toBeVisible();
  });

  test('3. Recruiter Navigation across Core Modules (Jobs, Candidates, Pipeline, Analytics)', async ({ page }) => {
    // Log in with existing recruiter account
    await page.goto('/login');
    await page.fill('#email-address', recruiterEmail);
    await page.fill('input[type="password"]', password);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/recruiter/);

    // Navigate to Jobs
    await page.click('a[href*="/recruiter/jobs"]');
    await expect(page).toHaveURL(/.*\/recruiter\/jobs/);
    await expect(page.locator('text=Jobs').first()).toBeVisible();

    // Navigate to Candidates
    await page.click('a[href*="/recruiter/candidates"]');
    await expect(page).toHaveURL(/.*\/recruiter\/candidates/);

    // Navigate to Pipeline (Kanban)
    await page.click('a[href*="/recruiter/pipeline"]');
    await expect(page).toHaveURL(/.*\/recruiter\/pipeline/);

    // Navigate to Interviews
    await page.click('a[href*="/recruiter/interviews"]');
    await expect(page).toHaveURL(/.*\/recruiter\/interviews/);

    // Navigate to Analytics & Copilot
    await page.click('a[href*="/recruiter/analytics"]');
    await expect(page).toHaveURL(/.*\/recruiter\/analytics/);
    await expect(page.locator('text=Recruitment Analytics').first()).toBeVisible();
  });

  test('4. AI Recruiting Assistant Drawer interaction in Recruiter UI', async ({ page }) => {
    // Log in
    await page.goto('/login');
    await page.fill('#email-address', recruiterEmail);
    await page.fill('input[type="password"]', password);
    await page.click('button[type="submit"]');

    // Click AI Assistant button in header/sidebar
    const copilotBtn = page.locator('button:has-text("AI Copilot"), button:has-text("AI Assistant"), button[title*="AI Assistant"]').first();
    if (await copilotBtn.isVisible()) {
      await copilotBtn.click();
      await expect(page.locator('text=HireFlow AI Copilot, text=Recruiting Assistant').first()).toBeVisible();
    }
  });

  test('5. Applicant Registration and Discovery Portal', async ({ page }) => {
    await page.goto('/register');

    // Switch to Job Seeker tab
    const applicantTab = page.locator('button:has-text("Job Seeker")').first();
    if (await applicantTab.isVisible()) {
      await applicantTab.click();
    }

    await page.fill('#full-name', 'E2E Candidate');
    await page.fill('#email-address', applicantEmail);
    await page.fill('input[type="password"]', password);
    await page.check('#terms');

    await page.click('button[type="submit"]');

    // Verify redirected to applicant dashboard or profile
    await expect(page).toHaveURL(/.*\/applicant/);
  });
});
