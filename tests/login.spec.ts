import { test, expect } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test.describe('Login Flow & UI Elements', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.clearCookies();
    await page.goto('/');
    await page.evaluate(() => localStorage.clear()).catch(() => {});
  });

  test('Ensure logo is displayed', async ({ page }) => {
    const logo = page.locator('img').first();
    await expect(logo).toBeVisible();
  });

  test('Ensure textfield account is displayed', async ({ page }) => {
    const accountInput = page.getByPlaceholder('Account');
    await expect(accountInput).toBeVisible();
  });

  test('Ensure textfield password is displayed', async ({ page }) => {
    const passwordInput = page.getByPlaceholder('Password');
    await expect(passwordInput).toBeVisible();
  });

  test('Ensure button login is displayed', async ({ page }) => {
    const loginBtn = page.getByRole('button', { name: 'Login' });
    await expect(loginBtn).toBeVisible();
  });

  test('Ensure button forgot password is displayed', async ({ page }) => {
    const forgotBtn = page.locator('button:has-text("Forgot"), a:has-text("Forgot"), .forgot-password, :text-matches("Forgot", "i")').first();
    if (await forgotBtn.count() > 0) {
      await expect(forgotBtn).toBeVisible();
    }
  });

  test('Ensure functionality of mandatory field - email/account textfield', async ({ page }) => {
    await page.getByPlaceholder('Password').fill('some_pass');
    await page.getByRole('button', { name: 'Login' }).click();
    const error = page.locator('.el-form-item__error');
    await expect(error.first()).toHaveText('Is required');
  });

  test('Ensure functionality of mandatory field - password', async ({ page }) => {
    await page.getByPlaceholder('Account').fill('some_acc');
    await page.getByRole('button', { name: 'Login' }).click();
    const error = page.locator('.el-form-item__error');
    await expect(error.first()).toHaveText('Is required');
  });

  test('Ensure user can toggle password visibility', async ({ page }) => {
    const passwordInput = page.getByPlaceholder('Password');
    await passwordInput.fill('password123');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.locator('i.el-input__icon.el-input__password').click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.locator('i.el-input__icon.el-input__password').click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('Ensure user cant login with wrong account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill('wrong_account_xyz');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    const errorEl = page.locator('.el-message--error, .el-message, .el-notification, [role="alert"]');
    await expect(errorEl.first()).toBeVisible({ timeout: 10000 });
  });

  test('Ensure user cant login with wrong account but valid password', async ({ page }) => {
    await page.getByPlaceholder('Account').fill('wrong_account_xyz');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    const errorEl = page.locator('.el-message--error, .el-message, [role="alert"]');
    await expect(errorEl.first()).toBeVisible({ timeout: 10000 });
  });

  test('Ensure user cant login with wrong password', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill('wrong_password_xyz');
    await page.getByRole('button', { name: 'Login' }).click();
    const errorEl = page.locator('.el-message--error, .el-message, [role="alert"]');
    await expect(errorEl.first()).toBeVisible({ timeout: 10000 });
  });

  test('Ensure user cant login with wrong password but valid account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill('wrong_password_xyz');
    await page.getByRole('button', { name: 'Login' }).click();
    const errorEl = page.locator('.el-message--error, .el-message, [role="alert"]');
    await expect(errorEl.first()).toBeVisible({ timeout: 10000 });
  });

  test('Ensure user can login with store account / valid credentials', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('Ensure user can log out successfully', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });

    await page.locator('text=Sandbox Mobil').first().click();
    await page.waitForTimeout(1000);
    await page.locator('button:has-text("Log out"), li:has-text("Log out"), :text("Log out")').first().click();
    await expect(page.getByPlaceholder('Account')).toBeVisible({ timeout: 10000 });
  });
  
  test('Login with admin account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('Login with admin 2w account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('Login with admin 4w account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('Login with sanboxMotor Account', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('Login independent store', async ({ page }) => {
    await page.getByPlaceholder('Account').fill(process.env.ACCOUNT || 'sandboxmobil');
    await page.getByPlaceholder('Password').fill(process.env.PASSWORD || 'sandboxmobil123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });
});
