import { test, expect } from '@playwright/test';

test.describe('HireFlow AI — 4-Plan Commercial Subscription & Pricing Suite', () => {
  const timestamp = Date.now();
  const recruiterEmail = `pricing_recruiter_${timestamp}@playwright-test.com`;
  const password = 'TestPassword123!';

  test('1. Dedicated /pricing page renders all 4 commercial plans with exact pricing & limits', async ({ page }) => {
    await page.goto('/pricing');

    await expect(page.locator('text=Predictable plans for every stage of hiring.').first()).toBeVisible();

    // 4 Plans
    await expect(page.locator('h3:text-is("Starter")')).toBeVisible();
    await expect(page.locator('h3:text-is("Growth")')).toBeVisible();
    await expect(page.locator('h3:text-is("Business")')).toBeVisible();
    await expect(page.locator('h3:text-is("Enterprise")')).toBeVisible();

    // Most Popular badge on Growth
    await expect(page.locator('text=MOST POPULAR').first()).toBeVisible();

    // Monthly rates
    await expect(page.locator('text=₹999').first()).toBeVisible();
    await expect(page.locator('text=₹2,499').first()).toBeVisible();
    await expect(page.locator('text=₹5,999').first()).toBeVisible();
    await expect(page.locator('text=Custom').first()).toBeVisible();

    // Key limits
    await expect(page.locator('text=1 recruiter account').first()).toBeVisible();
    await expect(page.locator('text=3 recruiter accounts').first()).toBeVisible();
    await expect(page.locator('text=10 recruiter accounts').first()).toBeVisible();
    await expect(page.locator('text=Custom recruiter capacity').first()).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_monthly.png',
      fullPage: false,
    });
  });

  test('2. Monthly / Annual toggle applies 15% discount and shows annual totals', async ({ page }) => {
    await page.goto('/pricing');

    const annualBtn = page.locator('button:has-text("Annual")').first();
    await expect(annualBtn).toBeVisible();
    await annualBtn.click();

    // 15% discounted monthly equivalents
    await expect(page.locator('text=₹849').first()).toBeVisible();
    await expect(page.locator('text=₹2,124').first()).toBeVisible();
    await expect(page.locator('text=₹5,099').first()).toBeVisible();

    // Annual totals
    await expect(page.locator('text=₹10,188 billed annually').first()).toBeVisible();
    await expect(page.locator('text=₹25,488 billed annually').first()).toBeVisible();
    await expect(page.locator('text=₹61,188 billed annually').first()).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_yearly.png',
      fullPage: false,
    });
  });

  test('3. Expandable feature comparison matrix toggles cleanly', async ({ page }) => {
    await page.goto('/pricing');

    const compareBtn = page.locator('button:has-text("Compare all features")').first();
    await expect(compareBtn).toBeVisible();
    await compareBtn.click();

    await expect(page.locator('text=Workspace & Processing Quotas').first()).toBeVisible();
    await expect(page.locator('text=AI Screening & Candidate Intelligence').first()).toBeVisible();
    await expect(page.locator('text=Security, Governance & Support').first()).toBeVisible();

    await page.screenshot({
      path: '/Users/ksruzanroy/.gemini/antigravity/brain/3ee98696-5e3e-46b1-9a6a-74dd136a6dd6/screenshots/pricing_matrix.png',
      fullPage: false,
    });
  });

  test('4. Enterprise Contact Sales form opens and submits inquiry', async ({ page }) => {
    await page.goto('/pricing');

    const enterpriseBtn = page.locator('button:has-text("Contact Sales")').first();
    await enterpriseBtn.click();

    await expect(page.locator('text=Contact Enterprise Sales').first()).toBeVisible();

    await page.fill('input[placeholder="Jane Doe"]', 'Lead Talent Architect');
    await page.fill('input[placeholder="jane@enterprise.com"]', 'architect@enterprise.org');
    await page.fill('input[placeholder="Acme Global Corporation"]', 'Global Scale ATS Inc');

    const submitBtn = page.locator('button:has-text("Request Consultation")').first();
    await submitBtn.click();

    await expect(page.locator('text=has been received').first()).toBeVisible();
  });

  test('5. Recruiter Dashboard displays Plan & Quotas bar with Manage Plan modal', async ({ page }) => {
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

    await expect(page).toHaveURL(/.*\/recruiter/);

    await expect(page.locator('text=Active Workspace').first()).toBeVisible();
    await expect(page.locator('text=Active Jobs').first()).toBeVisible();

    const managePlanBtn = page.locator('button:has-text("Manage Plan")').first();
    await expect(managePlanBtn).toBeVisible();
    await managePlanBtn.click();

    await expect(page.locator('text=Workspace Subscription & Limits').first()).toBeVisible();
    await expect(page.locator('h3:text-is("Growth")').first()).toBeVisible();
  });
});
