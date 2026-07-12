import { test, expect } from '@playwright/test';
import { getTestData } from './helpers';

test.describe('Purchase Order Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    const account = process.env.ACCOUNT;
    const password = process.env.PASSWORD;
    if (!account || !password) {
      throw new Error('ACCOUNT and PASSWORD environment variables must be set');
    }
    await page.getByPlaceholder('Account').fill(account);
    await page.getByPlaceholder('Password').fill(password);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('should create and save purchase order successfully', async ({ page }) => {
    const distributorName = getTestData('distributorName');
    const productCode = getTestData('productCode');

    if (!distributorName || !productCode) {
      throw new Error('Missing test data. Ensure distributor and product tests run first.');
    }

    await page.goto('/manage-purchase-order');
    await expect(page).toHaveTitle(/Purchase Order - SW POSS/);

    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-purchase-order/, { timeout: 15000 });

    // 1. Choose Order Type: PTGT is selected by default on page load.

    // 2. Select Distributor
    await page.locator('.el-form-item', { hasText: 'Distributor' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    // Fill required Order No.
    const randomPoSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const poNo = `PO_${randomPoSuffix}`;
    await page.locator('.el-form-item', { hasText: 'Order No.' }).locator('input').fill(poNo);
    await page.waitForTimeout(1000);

    // 3. Search and select Product
    await page.locator('.select-add .el-select').click();
    await page.waitForTimeout(1000);
    await page.keyboard.type(productCode);
    await page.waitForTimeout(2000);
    
    const suggestion = page.locator('.el-select-dropdown__item').filter({ hasText: productCode }).filter({ visible: true }).first();
    if (await suggestion.isVisible()) {
      await suggestion.click();
    } else {
      // Fallback: clear search input and select the first available product in the dropdown
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Backspace');
      await page.waitForTimeout(2000);
      await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    }
    await page.waitForTimeout(1000);

    // Click Add
    await page.locator('.select-add').getByRole('button', { name: 'Add' }).click();
    await page.waitForTimeout(2000);

    // 4. Fill Quantity inside table
    const qtyInput = page.locator('tbody tr').first().locator('input[type="number"]');
    await qtyInput.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await qtyInput.pressSequentially('10');
    await page.waitForTimeout(1000);

    // 5. Click Save
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await page.waitForURL(/.*manage-purchase-order/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Verify PO is created by searching
    await page.locator('input[placeholder="Order No"]').fill(poNo);
    await page.locator('button:has-text("Search")').filter({ visible: true }).first().click();
    await page.waitForTimeout(3000);

    const firstRow = page.locator('.order-table__row').nth(1);
    await expect(firstRow).toContainText(poNo, { timeout: 15000 });
  });
});
