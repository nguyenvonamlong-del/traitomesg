import { test, expect } from '@playwright/test';

test.describe('Key Integration Tests', () => {
  
  test.describe('Public Pages', () => {
    
    test('Public Guide is accessible without login', async ({ page }) => {
      await page.goto('/guide');
      
      await expect(page.locator('h1')).toContainText(/Welcome to Shrimp Farm|Chào Mừng/);
      await expect(page.getByTestId('button-toggle-language')).toBeVisible();
      await expect(page.getByTestId('button-login')).toBeVisible();
    });

    test('Language toggle works on public guide', async ({ page }) => {
      await page.goto('/guide');
      
      const title = page.locator('h1');
      await expect(title).toContainText('Welcome to Shrimp Farm');
      
      await page.getByTestId('button-toggle-language').click();
      await expect(title).toContainText('Chào Mừng');
    });

  });

  test.describe('Authentication', () => {
    
    test('Login page loads correctly', async ({ page }) => {
      await page.goto('/auth/login');
      
      await expect(page.locator('input[type="text"], input[name="username"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.getByRole('button', { name: /sign in|login|đăng nhập/i })).toBeVisible();
    });

    test('Admin can login successfully', async ({ page }) => {
      await page.goto('/auth/login');
      
      await page.locator('input[type="text"], input[name="username"]').fill('admin');
      await page.locator('input[type="password"]').fill('admin123');
      await page.getByRole('button', { name: /sign in|login|đăng nhập/i }).click();
      
      await page.waitForURL(/\/app/);
      await expect(page).toHaveURL(/\/app/);
    });

    test('Invalid credentials show error', async ({ page }) => {
      await page.goto('/auth/login');
      
      await page.locator('input[type="text"], input[name="username"]').fill('invalid');
      await page.locator('input[type="password"]').fill('invalid');
      await page.getByRole('button', { name: /sign in|login|đăng nhập/i }).click();
      
      await expect(page.locator('text=/invalid|error|không đúng/i')).toBeVisible({ timeout: 5000 });
    });

  });

  test.describe('Protected Routes', () => {
    
    test.beforeEach(async ({ page }) => {
      await page.goto('/auth/login');
      await page.locator('input[type="text"], input[name="username"]').fill('admin');
      await page.locator('input[type="password"]').fill('admin123');
      await page.getByRole('button', { name: /sign in|login|đăng nhập/i }).click();
      await page.waitForURL(/\/app/);
    });

    test('Dashboard loads with summary cards', async ({ page }) => {
      await expect(page).toHaveURL(/\/app/);
      
      const cards = page.locator('[class*="card"]');
      await expect(cards.first()).toBeVisible();
    });

    test('Ponds page shows pond list', async ({ page }) => {
      await page.goto('/app/ponds');
      
      await expect(page).toHaveURL('/app/ponds');
      await expect(page.locator('text=/pond|ao/i').first()).toBeVisible();
    });

    test('Inventory page loads with filters and tabs', async ({ page }) => {
      await page.goto('/app/inventory');
      
      await expect(page.getByTestId('text-inventory-title')).toBeVisible();
      await expect(page.getByTestId('button-date-last30')).toBeVisible();
      await expect(page.getByTestId('tab-feed')).toBeVisible();
      await expect(page.getByTestId('tab-treatments')).toBeVisible();
      await expect(page.getByTestId('tab-supplements')).toBeVisible();
    });

    test('Inventory date filters work', async ({ page }) => {
      await page.goto('/app/inventory');
      
      await page.getByTestId('button-date-last7').click();
      await expect(page.getByTestId('button-date-last7')).toBeVisible();
      
      await page.getByTestId('button-date-last90').click();
      await expect(page.getByTestId('button-date-last90')).toBeVisible();
    });

    test('Inventory tabs switch content', async ({ page }) => {
      await page.goto('/app/inventory');
      
      await page.getByTestId('tab-treatments').click();
      await page.getByTestId('tab-supplements').click();
      await page.getByTestId('tab-feed').click();
    });

    test('Help guide page loads for logged-in users', async ({ page }) => {
      await page.goto('/app/orientation');
      
      await expect(page.getByTestId('text-orientation-title')).toBeVisible();
      await expect(page.locator('text=/Your Role|Vai Trò/i')).toBeVisible();
    });

  });

  test.describe('Logout', () => {
    
    test('User can logout successfully', async ({ page }) => {
      await page.goto('/auth/login');
      await page.locator('input[type="text"], input[name="username"]').fill('admin');
      await page.locator('input[type="password"]').fill('admin123');
      await page.getByRole('button', { name: /sign in|login|đăng nhập/i }).click();
      await page.waitForURL(/\/app/);
      
      await page.locator('[class*="avatar"], [data-testid*="avatar"]').first().click();
      await page.getByRole('menuitem', { name: /logout|đăng xuất/i }).click();
      
      await page.waitForURL(/\/auth\/login/);
      await expect(page).toHaveURL(/\/auth\/login/);
    });

  });

});
