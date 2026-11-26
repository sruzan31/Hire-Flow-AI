import { test, expect } from '@playwright/test';

test.describe('HireFlow AI — 4-Tier Subscription & Pricing System E2E Suite', () => {
  const timestamp = Date.now();
  const recruiterEmail = `pricing_recruiter_${timestamp}@playwright-test.com`;
  const password = 'TestPassword123!';

  test('1. Dedicated /pricing page renders all 4 tiers with accurate pricing & features', async ({ page }) => {
    await page.goto('/pricing');

    // Header & title
    await expect(page.locator('text=Simple, Predictable Plans for Teams of All Sizes').first()).toBeVisible();

    // 4 Plans
    await expect(page.locator('text=Free').first()).toBeVisible();
    await expect(page.locator('text=Starter').first()).toBeVisible();
    await expect(page.locator('text=Professional').first()).toBeVisible();
    await expect(page.locator('text=Enterprise').first()).toBeVisible();

    // Most popular badge
    await expect(page.locator('text=MOST POPULAR').first()).toBeVisible();

    // Monthly rates
    await expect(page.locator('text=₹0').first()).toBeVisible();
    await expect(page.locator('text=₹999').first()).toBeVisible();
    await expect(page.locator('text=₹2,499').first()).toBeVisible();

    // Limits & bullet points
    await expect(page.locator('text=1 active job posting').first()).toBeVisible();
    await expect(page.locator('text=5 active job postings').first()).toBeVisible();
    await expect(page.locator('text=25 active job postings').first()).toBeVisible();
    await expect(page.locator('text=Unlimited job postings').first()).toBeVisible();

    // Screenshot of Monthly Pricing
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_monthly.png',
      fullPage: false,
    });
  });

  test('2. Billing cycle toggle dynamically updates prices and highlights annual savings', async ({ page }) => {
    await page.goto('/pricing');

    // Toggle to Yearly
    const yearlyBtn = page.locator('button:has-text("Yearly")').first();
    await expect(yearlyBtn).toBeVisible();
    await yearlyBtn.click();

    // Yearly rates
    await expect(page.locator('text=₹799').first()).toBeVisible();
    await expect(page.locator('text=₹1,999').first()).toBeVisible();
    await expect(page.locator('text=Save ₹2,400').first()).toBeVisible();
    await expect(page.locator('text=Save ₹6,000').first()).toBeVisible();

    // Screenshot of Yearly Pricing with Savings
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_yearly.png',
      fullPage: false,
    });
  });

  test('3. Feature Comparison Matrix displays all tiers and categorization', async ({ page }) => {
    await page.goto('/pricing');

    // Verify comparison table headers
    await expect(page.locator('text=Detailed Feature Comparison').first()).toBeVisible();
    await expect(page.locator('text=Capacity & Candidate Volume').first()).toBeVisible();
    await expect(page.locator('text=AI Screening & Intelligence').first()).toBeVisible();
    await expect(page.locator('text=Pipeline & Workflow Automation').first()).toBeVisible();

    // Screenshot of Comparison Matrix
    const tableElement = page.locator('text=Detailed Feature Comparison').first();
    await tableElement.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_matrix.png',
      fullPage: false,
    });
  });

  test('4. Enterprise Sales Consultation form opens and submits inquiry', async ({ page }) => {
    await page.goto('/pricing');

    // Click Contact Enterprise Sales
    const enterpriseBtn = page.locator('button:has-text("Contact Enterprise Sales")').first();
    await enterpriseBtn.click();

    // Modal should be visible
    await expect(page.locator('text=Enterprise Hiring Infrastructure Consultation').first()).toBeVisible();

    // Fill form with exact placeholders
    await page.fill('input[placeholder="Jane Doe"]', 'Lead Talent Architect');
    await page.fill('input[placeholder="jane@enterprise.com"]', 'architect@enterprise.org');
    await page.fill('input[placeholder="Acme Global Corporation"]', 'Global Scale ATS Inc');

    // Submit form
    const submitBtn = page.locator('button:has-text("Request Consultation")').first();
    await submitBtn.click();

    // Expect confirmation
    await expect(page.locator('text=has been received').first()).toBeVisible();
  });

  test('5. Recruiter Dashboard displays Plan & Quotas bar with Manage Plan modal', async ({ page }) => {
    // 1. Register a new Recruiter
    await page.goto('/register');
    const recruiterTab = page.locator('button:has-text("Hiring Manager")').first();
    if (await recruiterTab.isVisible()) {
      await recruiterTab.click();
    }
    await page.fill('#full-name', 'Subscription Tester');
    await page.fill('#email-address', recruiterEmail);
    await page.fill('input[placeholder="Acme Technologies"]', 'SaaS Tech Solutions');
    await page.fill('input[type="password"]', password);
    await page.check('#terms');
    await page.click('button[type="submit"]');

    // Land on recruiter overview
    await expect(page).toHaveURL(/.*\/recruiter/);

    // Verify Subscription Quota Bar
    await expect(page.locator('text=Active Workspace').first()).toBeVisible();
    await expect(page.locator('text=Active Jobs').first()).toBeVisible();
    await expect(page.locator('text=Candidate Profiles').first()).toBeVisible();

    // Capture screenshot of recruiter dashboard with quota meter
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/recruiter_subscription_bar.png',
      fullPage: false,
    });

    // Click "Manage Plan"
    const managePlanBtn = page.locator('button:has-text("Manage Plan")').first();
    await expect(managePlanBtn).toBeVisible();
    await managePlanBtn.click();

    // Modal opens with 4-tier cards
    await expect(page.locator('text=Workspace Subscription & Limits').first()).toBeVisible();
    await expect(page.locator('text=Professional').first()).toBeVisible();

    // Capture modal screenshot
    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/recruiter_plan_modal.png',
      fullPage: false,
    });
  });
});
