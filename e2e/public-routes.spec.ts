import { test, expect } from '@playwright/test';

test.describe('Public routes', () => {
  test('home page loads with mission copy for families', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Tigrigna Learning Portal/i }).first()).toBeVisible();
    await expect(page.getByText(/students aged 6–17/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Skip to main content/i })).toBeAttached();
  });

  test('login page shows welcome and role framing', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /^Welcome$/i })).toBeVisible();
    await expect(page.getByText(/Sign in to open your dashboard/i)).toBeVisible();
  });

  test('protected parent dashboard redirects anonymous users to login', async ({ page }) => {
    await page.goto('/parent/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });
});