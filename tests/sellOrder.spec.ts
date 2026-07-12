import { test, expect } from '@playwright/test';
import { getTestData } from './helpers';

test.describe('Sell Order Management', () => {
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
    await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
  });

  test('should create and save sell order successfully', async ({ page }) => {
    const customerName = getTestData('customerName');
    const customerPhone = getTestData('customerPhone');
    const productCode = getTestData('productCode');

    if (!customerName || !productCode) {
      throw new Error('Missing test data. Ensure customer and product tests run first.');
    }

    await page.goto('/manage-sell-order');
    await expect(page).toHaveTitle(/Sell Order - SW POSS/);

    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-sell-order/, { timeout: 15000 });

    // 1. Select Order Source -> WALK IN
    await page.locator('.el-form-item', { hasText: 'Order Source' }).locator('input').first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: 'WALK IN' }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    // 2. Search and select Customer
    const custSearchInput = page.locator('input[placeholder="Search customer name / mobile / plate no to add"]');
    await custSearchInput.click();
    await page.waitForTimeout(1000);
    await page.keyboard.type(customerName);
    await page.waitForTimeout(2000);
    const custSuggestion = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
    if (await custSuggestion.isVisible()) {
      await custSuggestion.click();
    } else {
      // Fallback to searching 'Automation' if the newly created customer is not indexed yet
      await custSearchInput.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Backspace');
      await page.keyboard.type('Automation');
      await page.waitForTimeout(2000);
      await page.locator('.el-select-dropdown__item').filter({ visible: true }).first().click();
    }
    await page.waitForTimeout(1000);

    // Click customer Add button to populate details
    await page.locator('button').filter({ hasText: 'Add' }).first().click();
    await page.waitForTimeout(2000);

    // If Plate No is still empty, fill it out
    const plateNoInput = page.locator('.el-form-item').filter({ hasText: /^Plate No$/ }).locator('input');
    const currentPlateNo = await plateNoInput.inputValue();
    if (!currentPlateNo) {
      await plateNoInput.fill('B1234ABC');
    }

    // 3. Select Vehicle Model (Cascader)
    await page.locator('.el-form-item', { hasText: 'Vehicle Model' }).locator('input').click();
    await page.waitForTimeout(1000);
    // Level 1
    const node1 = page.locator('.el-cascader-node').filter({ visible: true }).first();
    await node1.click();
    await page.waitForTimeout(1000);
    // Level 2
    const node2 = page.locator('.el-cascader-node').filter({ visible: true }).first();
    if (await node2.isVisible()) {
      await node2.click();
      await page.waitForTimeout(1000);
    }
    // Level 3
    const node3 = page.locator('.el-cascader-node').filter({ visible: true }).first();
    if (await node3.isVisible()) {
      await node3.click();
      await page.waitForTimeout(1000);
    }

    // 4. Search and select Product
    const prodSearchInput = page.locator('input[placeholder="Search product name / code to add"]');
    await prodSearchInput.click();
    await page.waitForTimeout(1000);
    await page.keyboard.type(productCode);
    await page.waitForTimeout(2000);
    const prodSuggestion = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
    await expect(prodSuggestion).toBeVisible({ timeout: 5000 });
    await prodSuggestion.click();
    await page.waitForTimeout(1000);

    // Click Add to add product to the table
    await page.locator('button').filter({ hasText: 'Add' }).last().click();
    await page.waitForTimeout(2000);

    // 5. Select Mechanic if visible/required
    const mechInput = page.locator('.el-form-item', { hasText: 'Mechanic' }).locator('input');
    if (await mechInput.isVisible()) {
      await mechInput.click();
      await page.waitForTimeout(2000);
      const mechOption = page.locator('.el-select-dropdown__item').filter({ visible: true }).first();
      if (await mechOption.isVisible()) {
        await mechOption.click();
        await page.waitForTimeout(1000);
      } else {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(1000);
      }
    }

    // 6. Select Payment Method -> Cash
    await page.locator('.el-form-item', { hasText: 'Payment Method' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: 'Cash' }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    // 7. Save Order
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await page.waitForURL(/.*manage-sell-order/, { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Verify it's created by searching
    await page.getByPlaceholder('Mobile Phone').fill(customerPhone || '08');
    await page.locator('button:has-text("Search")').filter({ visible: true }).first().click();
    await page.waitForTimeout(3000);

    const firstRow = page.locator('.order-table__row').nth(1);
    await expect(firstRow).toContainText(customerName, { timeout: 15000 });
  });
});
