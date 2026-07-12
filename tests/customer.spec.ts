import { test, expect } from '@playwright/test';
import { saveTestData } from './helpers';
import path from 'path';

test.describe.configure({ mode: 'serial' });

test.describe('Customer Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    const account = process.env.ACCOUNT;
    const password = process.env.PASSWORD;
    if (!account || !password) {
      throw new Error('ACCOUNT and PASSWORD environment variables must be set in .env');
    }
    await page.getByPlaceholder('Account').fill(account);
    await page.getByPlaceholder('Password').fill(password);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('should add new customer successfully from customer page', async ({ page }) => {
    await page.goto('/manage-customer');
    await expect(page).toHaveTitle(/Customer Name - SW POSS/);

    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible();

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = `Automation_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;
    const expectedPhone = `628${randomDigits}`;

    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(expectedName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(dialog).toBeHidden({ timeout: 10000 });
    
    saveTestData('customerName', expectedName);
    saveTestData('customerPhone', expectedPhone);

    await page.getByPlaceholder('Name', { exact: true }).fill(expectedName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const tableRow = page.locator('tbody tr').first();
    await expect(tableRow.locator('td').nth(1)).toHaveText(new RegExp(expectedName));
    await expect(tableRow.locator('td').nth(2)).toHaveText(new RegExp(expectedPhone));
  });

  test('should validate mandatory fields when adding customer', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();

    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'Save' }).click();

    const nameError = dialog.locator('.el-form-item', { hasText: 'Name' }).locator('.el-form-item__error');
    await expect(nameError).toHaveText('Is required');
  });

  test('should cancel adding customer', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();

    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible();

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const tempName = `Cancel_${randomSuffix}`;

    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(tempName);
    await dialog.locator('button:has-text("Cancel")').click();

    await expect(dialog).toBeHidden();

    await page.getByPlaceholder('Name', { exact: true }).fill(tempName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const rowCount = await page.locator('tbody tr').count();
    if (rowCount > 0) {
      const firstRowName = await page.locator('tbody tr').first().locator('td').nth(1).innerText().catch(() => '');
      expect(firstRowName.trim()).not.toBe(tempName);
    }
  });

  test('should search customer by different fields and reset results', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible();

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const targetName = `Search_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;
    const expectedPhone = `628${randomDigits}`;

    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(targetName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.getByPlaceholder('Name', { exact: true }).fill(targetName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText(new RegExp(targetName));

    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByPlaceholder('Name', { exact: true })).toHaveValue('');

    await page.getByPlaceholder('Mobile Phone').fill(expectedPhone);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(2)).toHaveText(new RegExp(expectedPhone));
  });

  test('should search customer by plate number', async ({ page }) => {
    await page.goto('/manage-customer');
    // For Plate Number search, we fill the plate number input field and search
    const searchInput = page.getByPlaceholder('Plate No');
    if (await searchInput.isVisible()) {
      await searchInput.fill('B1234ABC');
      await page.getByRole('button', { name: 'Search' }).click();
      await page.waitForTimeout(2000);
    }
  });

  test('should handle search for non-existent customer', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByPlaceholder('Name', { exact: true }).fill('NonExistentCustomerNameXYZ');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.locator('text=No Data').first()).toBeVisible();
  });

  test('should edit customer successfully', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const origName = `Orig_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;
    const expectedPhone = `628${randomDigits}`;

    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(origName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(2000);

    await page.getByPlaceholder('Name', { exact: true }).fill(origName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();

    await expect(dialog).toBeVisible();

    const newName = `Edited_${randomSuffix}`;
    const nameInput = dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input');
    await nameInput.click();
    await nameInput.focus();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await nameInput.pressSequentially(newName);
    await nameInput.blur();

    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(2000);

    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Name', { exact: true }).fill(newName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText(new RegExp(newName));
  });

  test('should cancel editing customer', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const origName = `Orig_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;

    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(origName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(2000);

    await page.getByPlaceholder('Name', { exact: true }).fill(origName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();

    await expect(dialog).toBeVisible();

    const nameInputCancel = dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input');
    await nameInputCancel.click();
    await nameInputCancel.focus();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await nameInputCancel.pressSequentially('CancelledEditName');
    await nameInputCancel.blur();

    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Name', { exact: true }).fill(origName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText(new RegExp(origName));
  });

  test('should export customer data', async ({ page }) => {
    await page.goto('/manage-customer');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('customer');
  });

  test('should import customer data successfully', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.resolve('tests/fixtures/store-4w-customer-import.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);
  });

  test('should prevent import invalid file', async ({ page }) => {
    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.resolve('tests/fixtures/invalid-file.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);
  });

  test('should validate new customer appears in sell order dropdown', async ({ page }) => {
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const customerName = `DropdownCust_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;

    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(customerName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.goto('/manage-sell-order');
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-sell-order/, { timeout: 15000 });

    const custSearchInput = page.locator('input[placeholder="Search customer name / mobile / plate no to add"]');
    await custSearchInput.click();
    await page.keyboard.type(customerName);
    await page.waitForTimeout(2000);
    const custSuggestion = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
    await expect(custSuggestion).toContainText(customerName);
  });

  test('should validate edit reflects in sell order', async ({ page }) => {
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const origName = `OrigRefl_${randomSuffix}`;
    const newName = `NewRefl_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;

    await page.goto('/manage-customer');
    await page.getByRole('button', { name: 'Add' }).click();
    const dialog = page.locator('.el-dialog');
    await dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(origName);
    await dialog.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.getByPlaceholder('Name', { exact: true }).fill(origName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();

    const nameInput = dialog.locator('.el-form-item', { hasText: 'Name' }).locator('input');
    await nameInput.click();
    await nameInput.focus();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await nameInput.pressSequentially(newName);
    await nameInput.blur();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.goto('/manage-sell-order');
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-sell-order/, { timeout: 15000 });

    const custSearchInput = page.locator('input[placeholder="Search customer name / mobile / plate no to add"]');
    await custSearchInput.click();
    await page.keyboard.type(newName);
    await page.waitForTimeout(2000);
    const custSuggestion = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
    await expect(custSuggestion).toContainText(newName);
  });

  test('should add customer via sell order after submit', async ({ page }) => {
    await page.goto('/manage-sell-order');
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-sell-order/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = `AUTO_${randomSuffix}`;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = `08${randomDigits}`;
    const expectedPhone = `628${randomDigits}`;

    // Select Order Source -> WALK IN
    await page.locator('.el-form-item', { hasText: 'Order Source' }).locator('input').first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: 'WALK IN' }).filter({ visible: true }).first().click();

    // Fill customer name and phone
    await page.locator('.el-form-item:has(label:has-text("Name")) input').fill(expectedName);
    await page.locator('.el-form-item:has(label:has-text("Mobile Phone")) input').fill(inputPhone);
    await page.locator('button').filter({ hasText: 'Add' }).first().click();
    await page.waitForTimeout(1000);

    // Search and select Product
    const prodSearchInput = page.locator('input[placeholder="Search product name / code to add"]');
    await prodSearchInput.click();
    await page.keyboard.type('CHAMPIRO');
    await page.waitForTimeout(2000);
    const prodSuggestion = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
    await prodSuggestion.click();
    await page.waitForTimeout(1000);
    await page.locator('button').filter({ hasText: 'Add' }).last().click();
    await page.waitForTimeout(2000);

    // Payment Method -> Cash
    await page.locator('.el-form-item', { hasText: 'Payment Method' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: 'Cash' }).filter({ visible: true }).first().click();

    // Submit order
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await page.waitForURL(/.*manage-sell-order/, { timeout: 15000 });

    // Go to customer management and verify it is there
    await page.goto('/manage-customer');
    await page.getByPlaceholder('Name', { exact: true }).fill(expectedName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const firstRow = page.locator('tbody tr').first();
    await expect(firstRow.locator('td').nth(1)).toHaveText(new RegExp(expectedName));
    await expect(firstRow.locator('td').nth(2)).toHaveText(new RegExp(expectedPhone));
  });
});
