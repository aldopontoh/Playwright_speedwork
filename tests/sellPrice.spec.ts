import { test, expect } from '@playwright/test';
import { getTestData, saveTestData } from './helpers';
import path from 'path';

test.describe('Sell Price Management', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.error('BROWSER ERROR:', err.message));
  });

  // Store-level inline sell price editing (requires sandboxmobil login)
  test.describe('Store Sell Price Inline Editing', () => {
    test.beforeEach(async ({ page, context }) => {
      await page.goto('/');
      await context.clearCookies();
      try {
        await page.evaluate(() => localStorage.clear());
        await page.evaluate(() => sessionStorage.clear());
      } catch (e) {}
      await page.goto('/');

      const account = process.env.ACCOUNT || 'sandboxmobil';
      const password = process.env.PASSWORD || 'sandboxmobil123';
      await page.getByPlaceholder('Account').fill(account);
      await page.getByPlaceholder('Password').fill(password);
      await page.getByRole('button', { name: 'Login' }).click();
      await expect(page).toHaveURL(/.*dashboard\/summary/, { timeout: 15000 });
    });

    test('should search for product and edit sell price inline successfully', async ({ page }) => {
      const productCode = getTestData('productCode') || 'B735';

      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);
      await expect(page).toHaveTitle(/Sell Price - SW POSS/);

      // Search for product
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(productCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);

      const firstRow = page.locator('tbody tr').first();
      const cell2 = firstRow.locator('td').nth(2);
      const editIcon = cell2.locator('.edit-popper, i.iconedit-line');
      await editIcon.click();
      await page.waitForTimeout(2000);

      // Fill in the new sell price
      const input = page.getByPlaceholder('Sell Price').first();
      await input.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Backspace');
      await input.pressSequentially('150000');

      // Save changes
      const saveBtn = page.locator('button:has-text("Save")').filter({ visible: true }).first();
      await saveBtn.click();
      await page.waitForTimeout(2000);

      // Assert that sell price cell displays the updated value
      await expect(cell2).toContainText('150');
    });
  });

  // Admin-level Price Rule Management (requires adminmigration2w login)
  test.describe('Admin Price Rules', () => {
    test.describe.configure({ mode: 'serial' });

    let createdRuleName = '';
    let selectedProductCode = '';
    let selectedProductName = '';

    test.beforeEach(async ({ page, context }) => {
      await page.goto('/');
      await context.clearCookies();
      try {
        await page.evaluate(() => localStorage.clear());
        await page.evaluate(() => sessionStorage.clear());
      } catch (e) {}
      await page.goto('/');

      await page.getByPlaceholder('Account').fill('adminmigration2w');
      await page.getByPlaceholder('Password').fill('W1234567');
      await page.getByRole('button', { name: 'Login' }).click();
      await page.waitForURL(/.*dashboard.*/, { timeout: 15000 });
    });

    test('Add Sell Price Rule successfully', async ({ page }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // 1. Click Add to open form so we can open Product dialog to get the product details
      const addBtn = page.locator('button:has-text("Add")').first();
      await addBtn.click();
      await page.waitForURL(/.*add-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(2000);

      // Open Choose Product dialog
      await page.locator('button.el-button--success:has-text("Add")').last().click();
      await page.waitForTimeout(2000);
      const productModal = page.locator('.el-dialog').filter({ hasText: 'Choose Product' });
      const dialogFirstRow = productModal.locator('.el-table__body tr').first();
      await expect(dialogFirstRow).toBeVisible({ timeout: 10000 });

      selectedProductCode = await dialogFirstRow.locator('td').nth(1).innerText();
      selectedProductName = await dialogFirstRow.locator('td').nth(2).innerText();
      
      console.log(`[TEST LOG] Found product code: ${selectedProductCode}, name: ${selectedProductName}`);

      // Close dialog and go back to list page to clean up conflicting rules
      await productModal.getByRole('button', { name: 'Cancel' }).click();
      await page.waitForTimeout(1000);
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // Search for the product name
      console.log(`[TEST LOG] Searching for product: ${selectedProductName}`);
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductName);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(3000);

      // Deactivate any active rules for this product
      const rowsCount = await page.locator('tbody tr').count();
      console.log(`[TEST LOG] Found ${rowsCount} rule rows under search results.`);
      for (let i = 0; i < rowsCount; i++) {
        const row = page.locator('tbody tr').nth(i);
        const switchBtn = row.locator('.el-switch');
        const switchInput = switchBtn.locator('input');
        if (await switchBtn.isVisible()) {
          const isChecked = await switchInput.getAttribute('aria-checked');
          console.log(`[TEST LOG] Row ${i} active status: ${isChecked}`);
          if (isChecked === 'true') {
            console.log(`[TEST LOG] Clicking switch button to deactivate row ${i}...`);
            await switchBtn.locator('.el-switch__core').click();
            await page.waitForTimeout(1000);
            const confirmPopover = page.locator('button:has-text("Deactivate")').filter({ visible: true }).first();
            if (await confirmPopover.isVisible()) {
              await confirmPopover.click();
              await page.waitForTimeout(2000);
              console.log(`[TEST LOG] Row ${i} deactivated successfully.`);
            }
          }
        }
      }

      // 2. Now add the new rule
      await page.locator('button:has-text("Add")').first().click();
      await page.waitForURL(/.*add-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(2000);

      const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
      createdRuleName = 'PriceRule_' + randomSuffix;

      // Fill name (using strict label filter to prevent matching other elements containing 'Name')
      await page.locator('.el-form-item').filter({ has: page.locator('label').filter({ hasText: /^\*?Name$/ }) }).locator('input').first().fill(createdRuleName);

      // Fill period using calendar click interactions
      await page.locator('.el-date-editor--datetimerange').first().click();
      await page.waitForTimeout(1000);
      const calendarPanel = page.locator('.el-date-range-picker').filter({ visible: true }).first();
      await calendarPanel.locator('td.available').first().click();
      await calendarPanel.locator('td.available').last().click();
      await calendarPanel.locator('button:has-text("OK")').first().click();
      await page.waitForTimeout(1000);

      // Select Order Source
      await page.locator('.el-form-item').filter({ hasText: 'Order Source' }).locator('.el-select').click();
      await page.waitForTimeout(1000);
      await page.locator('.el-select-dropdown__item:has-text("Walk In")').first().click();

      // Add Store
      await page.locator('button.el-button--success:has-text("Add")').first().click({ force: true });
      await page.waitForTimeout(2000);
      const storeModal = page.locator('.el-dialog').filter({ hasText: 'Choose Store' });
      await storeModal.locator('input').first().fill('SBM01');
      await storeModal.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);
      await storeModal.locator('.el-table__body tr').first().locator('.el-checkbox__inner').click();
      await storeModal.getByRole('button', { name: 'OK' }).click();
      await page.waitForTimeout(2000);

      // Add Product (select the same product selectedProductCode)
      await page.locator('button.el-button--success:has-text("Add")').last().click({ force: true });
      await page.waitForTimeout(2000);
      const productModal2 = page.locator('.el-dialog').filter({ hasText: 'Choose Product' });
      const dialogFirstRow2 = productModal2.locator('.el-table__body tr').first();
      await expect(dialogFirstRow2).toBeVisible({ timeout: 10000 });
      await dialogFirstRow2.locator('.el-checkbox__inner').click();
      await productModal2.getByRole('button', { name: 'OK' }).click();
      await page.waitForTimeout(2000);

      // Save stable product to test data
      saveTestData('stableProductCode', selectedProductCode);
      saveTestData('stableProductName', selectedProductName);

      // Set Price in Product List table (under .mini-rulelist__wrapper)
      const productRow = page.locator('.mini-rulelist__wrapper tbody tr').first();
      await expect(productRow).toBeVisible({ timeout: 10000 });
      await productRow.locator('input[type="text"]').fill('100000');

      // Submit
      await page.getByRole('button', { name: 'Submit' }).click();
      await page.waitForURL(/.*manage-sellprice.*/, { timeout: 25000 });
      await page.waitForTimeout(3000);

      // Verify rule was created (Search by product code!)
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);
      const ruleRow = page.locator('tbody tr').filter({ hasText: createdRuleName }).first();
      await expect(ruleRow).toBeVisible();
    });

    test('Cancel Add Sell Price', async ({ page }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      const addBtn = page.locator('button:has-text("Add")').first();
      await addBtn.click();
      await page.waitForURL(/.*add-sellprice.*/, { timeout: 15000 });

      // Fill name and cancel
      await page.locator('.el-form-item').filter({ has: page.locator('label').filter({ hasText: /^\*?Name$/ }) }).locator('input').first().fill('CancelRule_' + Date.now());
      await page.getByRole('button', { name: 'Cancel' }).first().click();

      await page.waitForURL(/.*manage-sellprice.*/, { timeout: 15000 });
    });

    test('Validation of Mandatory Fields', async ({ page }) => {
      await page.goto('/add-sellprice');
      await page.waitForTimeout(3000);

      // Click Submit with empty fields
      await page.getByRole('button', { name: 'Submit' }).click();
      await page.waitForTimeout(1000);

      // Verify validation warning is shown
      const form = page.locator('form');
      await expect(form).toContainText(/Is required/i);
    });

    test('Edit Sell Price successfully', async ({ page }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // Search by product code
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);

      const ruleRow = page.locator('tbody tr').filter({ hasText: createdRuleName }).first();
      await ruleRow.locator('button:has-text("Edit")').click();
      await page.waitForURL(/.*edit-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(2000);

      // Modify rule name suffix
      const updatedName = createdRuleName + '_Edit';
      await page.locator('.el-form-item').filter({ has: page.locator('label').filter({ hasText: /^\*?Name$/ }) }).locator('input').first().fill(updatedName);

      // Submit edits
      await page.getByRole('button', { name: 'Submit' }).click();
      await page.waitForURL(/.*manage-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(3000);

      // Search by product code and verify updated rule name
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);
      const updatedRow = page.locator('tbody tr').filter({ hasText: updatedName }).first();
      await expect(updatedRow).toBeVisible();

      // Reset rule name state for downstream tests
      createdRuleName = updatedName;
    });

    test('Copy Sell Price successfully', async ({ page, context }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // Search by product code
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);

      const ruleRow = page.locator('tbody tr').filter({ hasText: createdRuleName }).first();
      await ruleRow.locator('button:has-text("Copy")').click();
      await page.waitForURL(/.*(add|copy)-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(2000);

      const copiedName = createdRuleName + '_Copy';
      await page.locator('.el-form-item').filter({ has: page.locator('label').filter({ hasText: /^\*?Name$/ }) }).locator('input').first().fill(copiedName);

      // Deactivate the original active rule on a separate page first to avoid conflict on submit
      const adminPage = await context.newPage();
      await adminPage.goto('https://pos-dev.speedwork.id/manage-sellprice');
      await adminPage.waitForTimeout(3000);
      await adminPage.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await adminPage.locator('.search-input__btn').click();
      await adminPage.waitForTimeout(2000);

      const originalRow = adminPage.locator('tbody tr').filter({ hasText: createdRuleName }).first();
      const switchBtn = originalRow.locator('.el-switch');
      if (await switchBtn.locator('input').getAttribute('aria-checked') === 'true') {
        await switchBtn.locator('.el-switch__core').click();
        await adminPage.waitForTimeout(1000);
        const confirmPopover = adminPage.locator('button:has-text("Deactivate")').filter({ visible: true }).first();
        if (await confirmPopover.isVisible()) {
          await confirmPopover.click();
          await adminPage.waitForTimeout(2000);
        }
      }
      await adminPage.close();

      // Submit copy
      await page.getByRole('button', { name: 'Submit' }).click();
      await page.waitForURL(/.*manage-sellprice.*/, { timeout: 15000 });
      await page.waitForTimeout(3000);

      // Search by product code and verify copied rule displays
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);
      const copiedRow = page.locator('tbody tr').filter({ hasText: copiedName }).first();
      await expect(copiedRow).toBeVisible();

      // Reset createdRuleName to copiedName for downstream tests (Deactivate)
      createdRuleName = copiedName;
    });

    test('Deactivate Sell Price successfully', async ({ page }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // Search by product code
      await page.locator('input[placeholder="Product Name/Product Code"]').fill(selectedProductCode);
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);

      const ruleRow = page.locator('tbody tr').filter({ hasText: createdRuleName }).first();
      const switchBtn = ruleRow.locator('.el-switch');
      await switchBtn.locator('.el-switch__core').click();
      await page.waitForTimeout(1000);

      // Confirm deactivation popover
      const confirmPopover = page.locator('button:has-text("Deactivate")').filter({ visible: true }).first();
      await confirmPopover.click();
      await page.waitForTimeout(2000);

      // Verify toggle status disabled
      await expect(switchBtn.locator('input')).toHaveAttribute('aria-checked', 'false');
    });

    test('Excel Import and validations', async ({ page }) => {
      await page.goto('/add-sellprice');
      await page.waitForTimeout(3000);

      // 1. Import valid Excel file
      // Open Choose Product dialog
      await page.locator('button.el-button--success:has-text("Add")').last().click();
      await page.waitForTimeout(2000);

      let productModal = page.locator('.el-dialog').filter({ hasText: 'Choose Product' });
      await productModal.locator('#tab-upload').click();
      await page.waitForTimeout(1000);

      const fileChooserPromise = page.waitForEvent('filechooser');
      await productModal.locator('.upload-row__file').click();
      const fileChooser = await fileChooserPromise;

      const validFilePath = path.join(__dirname, 'fixtures', 'admin-2w-sellprice-import.xlsx');
      await fileChooser.setFiles(validFilePath);
      await page.waitForTimeout(2000);

      // Click Upload
      await productModal.locator('.select-dialog__upload button:has-text("Upload")').click();

      // Wait for success toast message
      const toast = page.locator('.el-message, .el-notification');
      await expect(toast).toContainText(/Succss, click.*here.*to check it/i);
      await page.waitForTimeout(3000);

      // 2. Import invalid Excel file
      // Re-open Choose Product dialog (since previous upload automatically closed it)
      await page.locator('button.el-button--success:has-text("Add")').last().click();
      await page.waitForTimeout(2000);

      productModal = page.locator('.el-dialog').filter({ hasText: 'Choose Product' });
      await productModal.locator('#tab-upload').click();
      await page.waitForTimeout(1000);

      const fileChooserPromise2 = page.waitForEvent('filechooser');
      await productModal.locator('.upload-row__file').click();
      const fileChooser2 = await fileChooserPromise2;

      const invalidFilePath = path.join(__dirname, 'fixtures', 'invalid-file.xlsx');
      await fileChooser2.setFiles(invalidFilePath);
      await page.waitForTimeout(2000);

      // Click Upload
      await productModal.locator('.select-dialog__upload button:has-text("Upload")').click();

      // Wait for error toast message
      await expect(page.locator('.el-message, .el-notification').first()).toContainText(/File format is wrong/i);
    });

    test('Ensure displayed NO DATA on invalid search', async ({ page }) => {
      await page.goto('/manage-sellprice');
      await page.waitForTimeout(3000);

      // Search non-existent rule
      await page.locator('input[placeholder="Product Name/Product Code"]').fill('NonExistentRule_' + Date.now());
      await page.locator('.search-input__btn').click();
      await page.waitForTimeout(2000);

      await expect(page.locator('.el-table__empty-text')).toContainText(/No Data/i);
    });
  });
});
