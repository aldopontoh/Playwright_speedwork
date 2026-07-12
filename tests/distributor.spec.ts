import { test, expect } from '@playwright/test';
import { saveTestData } from './helpers';
import path from 'path';

test.describe.configure({ mode: 'serial' });

test.describe('Distributor Management', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
    const account = process.env.ACCOUNT;
    const password = process.env.PASSWORD;
    if (!account || !password) {
      throw new Error('ACCOUNT and PASSWORD environment variables must be set');
    }
    await page.getByPlaceholder('Account').fill(account);
    await page.getByPlaceholder('Password').fill(password);
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('should add new distributor successfully and verify via search', async ({ page }) => {
    await page.goto('/manage-distributor');
    await expect(page).toHaveTitle(/Distributor - SW POSS/);
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible({ timeout: 10000 });

    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });
    await expect(page).toHaveTitle(/Add Distributor - SW POSS/);

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = 'Dist_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;
    const expectedPhone = '628' + randomDigits;

    // Fill form fields
    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(expectedName);

    // Select Province
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    // Select City
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search for distributor
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const firstRow = page.locator('tbody tr').first();
    await expect(firstRow).toContainText(expectedName);
    await expect(firstRow).toContainText(expectedCode);

    // Save test data for subsequent test files
    saveTestData('distributorName', expectedName);
    saveTestData('distributorCode', expectedCode);
    saveTestData('distributorPhone', expectedPhone);
  });

  test('should validate mandatory fields when adding distributor', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(1000);

    const requiredFields = ['External Code', 'Name', 'Province', 'City', 'Address', 'Email', 'Mobile Phone'];
    for (const field of requiredFields) {
      const errorLocator = page.locator('.el-form-item', { hasText: field }).locator('.el-form-item__error');
      await expect(errorLocator).toBeVisible();
      await expect(errorLocator).toHaveText('Is required');
    }
  });

  test('should cancel adding distributor', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const tempName = 'CancelDist_' + randomSuffix;

    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(tempName);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });

    await page.getByPlaceholder('Name / External Code').fill(tempName);
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.locator('text=No Data').first()).toBeVisible();
  });

  test('should edit distributor successfully', async ({ page }) => {
    await page.goto('/manage-distributor');
    
    // Add a distributor to edit
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const origName = 'DistOrig_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(origName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search and click Edit
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await page.waitForURL(/.*edit-distributor/, { timeout: 15000 });

    const newName = 'DistEdit_' + randomSuffix;
    const nameInput = page.locator('.el-form-item', { hasText: 'Name' }).locator('input');
    await expect(nameInput).toHaveValue(origName, { timeout: 10000 });
    await nameInput.fill(newName);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Verify change
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(newName);
  });

  test('should cancel editing distributor', async ({ page }) => {
    await page.goto('/manage-distributor');
    
    // Add a distributor to edit
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const origName = 'DistOrig_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(origName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search and click Edit
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await page.waitForURL(/.*edit-distributor/, { timeout: 15000 });

    const newName = 'DistEdit_' + randomSuffix;
    const nameInput = page.locator('.el-form-item', { hasText: 'Name' }).locator('input');
    await expect(nameInput).toHaveValue(origName, { timeout: 10000 });
    await nameInput.fill(newName);

    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Verify not changed
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(origName);
  });

  test('should deactivate distributor successfully', async ({ page }) => {
    await page.goto('/manage-distributor');
    
    // Add a distributor to deactivate
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const targetName = 'Deact_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(targetName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const row = page.locator('tbody tr').filter({ hasText: targetName }).first();
    const switchEl = row.locator('.el-switch');
    await switchEl.click();
    await page.waitForTimeout(1000);

    // Popover
    const popover = page.locator('.el-popover').filter({ hasText: 'Are you sure to deactivate it' }).filter({ visible: true });
    await popover.locator('button.el-button--primary').click();
    await page.waitForTimeout(2000);

    const switchInput = switchEl.locator('input');
    await expect(switchInput).toHaveAttribute('aria-checked', 'false');
  });

  test('should cancel deactivating distributor', async ({ page }) => {
    await page.goto('/manage-distributor');
    
    // Add a distributor
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const targetName = 'DeactCancel_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(targetName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const row = page.locator('tbody tr').filter({ hasText: targetName }).first();
    const switchEl = row.locator('.el-switch');
    await switchEl.click();
    await page.waitForTimeout(1000);

    // Popover
    const popover = page.locator('.el-popover').filter({ hasText: 'Are you sure to deactivate it' }).filter({ visible: true });
    await popover.locator('button').first().click();
    await page.waitForTimeout(2000);

    const switchInput = switchEl.locator('input');
    await expect(switchInput).toHaveAttribute('aria-checked', 'true');
  });

  test('should validate Province dialog (cancel, special chars, mandatory fields)', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const provinceFormItem = page.locator('.el-form-item', { hasText: 'Province' });
    await provinceFormItem.locator('text=Click to enter').click();
    await page.waitForTimeout(1000);

    const popover = page.locator('.el-popover').filter({ visible: true });
    const popoverInput = popover.locator('input');

    // 1. Cancel Province dialog
    await popoverInput.fill('Papua Pegunungan');
    await popover.locator('button:has-text("Cancel")').click();
    await expect(popover).toBeHidden();
    await expect(provinceFormItem.locator('input')).toHaveValue('');

    // 2. Mandatory field validation
    await provinceFormItem.locator('text=Click to enter').click();
    await page.waitForTimeout(1000);
    await popover.locator('button:has-text("Save")').click();
    await expect(popover.locator('.el-form-item__error')).toBeVisible();

    // 3. Special characters validation
    await popoverInput.fill('!@#');
    await expect(popover.locator('.el-form-item__error')).toBeVisible();

    // 4. Add province successfully
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedProvince = 'Province Automation ' + randomSuffix;
    await popoverInput.fill(expectedProvince);
    await popover.locator('button:has-text("Save")').click();
    await expect(popover).toBeHidden();
    
    await expect(provinceFormItem.locator('input')).toHaveValue(expectedProvince);
  });

  test('should validate City dialog (cancel, special chars, mandatory fields)', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const cityFormItem = page.locator('.el-form-item', { hasText: 'City' });
    await cityFormItem.locator('text=Click to enter').click();
    await page.waitForTimeout(1000);

    const popover = page.locator('.el-popover').filter({ visible: true });
    const popoverInput = popover.locator('input');

    // 1. Cancel City dialog
    await popoverInput.fill('Panyabungan Kota');
    await popover.locator('button:has-text("Cancel")').click();
    await expect(popover).toBeHidden();
    await expect(cityFormItem.locator('input')).toHaveValue('');

    // 2. Mandatory field validation
    await cityFormItem.locator('text=Click to enter').click();
    await page.waitForTimeout(1000);
    await popover.locator('button:has-text("Save")').click();
    await expect(popover.locator('.el-form-item__error')).toBeVisible();

    // 3. Special characters validation
    await popoverInput.fill('!@#');
    await expect(popover.locator('.el-form-item__error')).toBeVisible();

    // 4. Add city successfully
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedCity = 'City Automation ' + randomSuffix;
    await popoverInput.fill(expectedCity);
    await popover.locator('button:has-text("Save")').click();
    await expect(popover).toBeHidden();
    
    await expect(cityFormItem.locator('input')).toHaveValue(expectedCity);
  });

  test('should validate maximum 10 email can be added', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = 'Dist_' + randomSuffix;
    const expectedCode = 'DCode_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(expectedName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');

    // 10 emails separated by comma
    const emailList = Array.from({ length: 10 }, (_, i) => `dist_${i}_${randomSuffix}@test.com`);
    const tenEmails = emailList.join(',');

    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(tenEmails);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search and verify emails
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const firstRow = page.locator('tbody tr').first();
    await expect(firstRow).toContainText(expectedName);
    // Click edit to check email field contains all 10 emails
    await firstRow.getByRole('button', { name: 'Edit' }).click();
    await page.waitForURL(/.*edit-distributor/, { timeout: 15000 });
    await expect(page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea')).toHaveValue(tenEmails);
  });

  test('should validate error message when more than 10 emails are added', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    // 11 emails separated by comma
    const emailList = Array.from({ length: 11 }, (_, i) => `dist_${i}_${randomSuffix}@test.com`);
    const elevenEmails = emailList.join(',');

    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(elevenEmails);
    
    // Trigger validation
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(1000);

    const emailError = page.locator('.el-form-item', { hasText: 'Email' }).locator('.el-form-item__error');
    await expect(emailError).toBeVisible();
    await expect(emailError).toHaveText('Up to 10 can be added');
  });

  test('should search distributor by different fields and reset results', async ({ page }) => {
    await page.goto('/manage-distributor');
    
    // Add a distributor to search
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = 'DistSearch_' + randomSuffix;
    const expectedCode = 'DCodeSearch_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(expectedName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    const selectedProvince = await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').inputValue();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    const selectedCity = await page.locator('.el-form-item', { hasText: 'City' }).locator('input').inputValue();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Search by Name
    await page.getByPlaceholder('Name / External Code').fill(expectedName);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toContainText(expectedName);

    // Reset search
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByPlaceholder('Name / External Code')).toHaveValue('');

    // Search by External Code
    await page.getByPlaceholder('Name / External Code').fill(expectedCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toContainText(expectedName);

    // Reset search
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);

    // Search by Province
    const provinceInput = page.getByPlaceholder('Province');
    await provinceInput.click();
    await page.waitForTimeout(1000);
    await provinceInput.fill(selectedProvince);
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: selectedProvince }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(5)).toContainText(selectedProvince);

    // Reset search
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);

    // Search by City
    const cityInput = page.getByPlaceholder('City');
    await cityInput.click();
    await page.waitForTimeout(1000);
    await cityInput.fill(selectedCity);
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: selectedCity }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(4)).toContainText(selectedCity);

    // Reset search
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);

    // Search by Owner
    const ownerName = await page.locator('tbody tr').first().locator('td').nth(2).innerText();
    if (ownerName.trim()) {
      const ownerInput = page.locator('input[placeholder="Owner"]');
      await ownerInput.click();
      await page.waitForTimeout(1000);
      await ownerInput.fill(ownerName);
      await page.waitForTimeout(1000);
      await page.locator('.el-select-dropdown__item').filter({ hasText: ownerName }).filter({ visible: true }).first().click();
      await page.waitForTimeout(1000);
      await page.getByRole('button', { name: 'Search' }).click();
      await page.waitForTimeout(2000);
      await expect(page.locator('tbody tr').first().locator('td').nth(2)).toContainText(ownerName);
    }
  });

  test('should validate new distributor appears in purchase order page search', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.locator('button:has-text("Add")').first().click();
    await page.waitForURL(/.*add-distributor/, { timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const expectedName = 'DistPO_' + randomSuffix;
    const expectedCode = 'DCodePO_' + randomSuffix;
    const randomDigits = Array.from({ length: 7 }, () => Math.floor(Math.random() * 10)).join('');
    const inputPhone = '08' + randomDigits;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(expectedCode);
    await page.locator('.el-form-item', { hasText: 'Name' }).locator('input').fill(expectedName);

    // Select Province & City
    await page.locator('.el-form-item', { hasText: 'Province' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item', { hasText: 'City' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    await page.locator('.el-form-item', { hasText: 'Address' }).locator('input').fill('Jl. Sudirman No. 10');
    await page.locator('.el-form-item', { hasText: 'Postcode' }).locator('input').fill('10110');
    await page.locator('.el-form-item', { hasText: 'Email' }).locator('textarea').fill(`dist_${randomSuffix}@test.com`);
    await page.locator('.el-form-item', { hasText: 'Mobile Phone' }).locator('input').fill(inputPhone);

    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-distributor/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Go to Purchase Order page
    await page.goto('/manage-purchase-order');
    await page.waitForTimeout(2000);

    // Select Distributor filter
    const distInput = page.getByPlaceholder('Distributor').first();
    await distInput.click();
    await page.waitForTimeout(1000);
    await distInput.fill(expectedName);
    await page.waitForTimeout(2000);

    const suggestion = page.locator('.el-select-dropdown__item').filter({ hasText: expectedName }).filter({ visible: true }).first();
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await page.waitForTimeout(1000);

    await expect(distInput).toHaveValue(expectedName);
  });

  test('should export distributor data', async ({ page }) => {
    await page.goto('/manage-distributor');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('distributor');
  });

  test('should import distributor data successfully', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.resolve('tests/fixtures/store-4w-distributor-import.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);
  });

  test('should prevent import invalid file', async ({ page }) => {
    await page.goto('/manage-distributor');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.resolve('tests/fixtures/invalid-file.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);
  });
});
