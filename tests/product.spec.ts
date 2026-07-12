import { test, expect } from '@playwright/test';
import { saveTestData, getTestData } from './helpers';
import path from 'path';

test.describe.configure({ mode: 'serial' });

test.describe('Product Management', () => {
  test.beforeEach(async ({ page, context }) => {
    // 1. Navigate first so we are on the correct origin, then clear session cookies and localStorage
    await page.goto('/');
    await context.clearCookies();
    try {
      await page.evaluate(() => localStorage.clear());
      await page.evaluate(() => sessionStorage.clear());
    } catch (e) {
      // Ignore origin/security errors if any
    }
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

  // --- BRAND CRUD ---
  test('Brand CRUD (Add, Edit, Cancel, Special characters, Mandatory fields)', async ({ page }) => {
    test.setTimeout(120000);
    // Add Brand
    await page.goto('/product-brand');
    await expect(page.getByRole('button', { name: 'Add' }).first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Add' }).first().click();
    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible({ timeout: 15000 });
    
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const brandName = 'Automation_' + randomSuffix;
    await dialog.getByPlaceholder('Type Brand').fill(brandName);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify added brand
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandName);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(brandName);

    // Edit Brand
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible();
    const brandNameEdited = 'Automation_Edit_' + randomSuffix;
    const brandInput = dialog.getByPlaceholder('Type Brand');
    await brandInput.fill(brandNameEdited);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify edited brand
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandNameEdited);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(brandNameEdited);

    // Cancel Add Brand
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    const tempBrandCancel = 'CancelBrand_' + randomSuffix;
    await dialog.getByPlaceholder('Type Brand').fill(tempBrandCancel);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify brand cancel not added
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(tempBrandCancel);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('text=No Data').first()).toBeVisible();

    // Cancel Edit Brand
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandNameEdited);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible();
    await brandInput.fill('Cancelled_' + randomSuffix);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify original brand name remains
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandNameEdited);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(brandNameEdited);

    // Brand Special Characters (Disallowed then Allowed)
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    const brandSpecialDisallowed = 'Brand_@#$%-spec_' + randomSuffix;
    await dialog.getByPlaceholder('Type Brand').fill(brandSpecialDisallowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    const specErrorMsg = dialog.locator('.el-form-item__error');
    await expect(specErrorMsg).toContainText(/collection/i);

    const brandSpecialAllowed = 'Brand-Special_Char_' + randomSuffix;
    const brandInputSpec = dialog.getByPlaceholder('Type Brand');
    await brandInputSpec.fill(brandSpecialAllowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify special character brand
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(brandSpecialAllowed);

    // Brand Mandatory Fields
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Save' }).click();
    const errorMsg = dialog.locator('.el-form-item__error');
    await expect(errorMsg).toHaveText(/required/i);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Cleanup / Delete Brand Special
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);

    // Delete Brand Edit
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(brandNameEdited);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);
  });

  // --- CATEGORY CRUD ---
  test('Category CRUD (Add, Edit, Cancel, Special characters, Mandatory fields)', async ({ page }) => {
    test.setTimeout(120000);
    // Add Category
    await page.goto('/product-category');
    await expect(page.getByRole('button', { name: 'Add' }).first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Add' }).first().click();
    const dialog = page.locator('.el-dialog');
    await expect(dialog).toBeVisible({ timeout: 15000 });

    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const catName = 'Automation_' + randomSuffix;
    await dialog.getByPlaceholder('Type Category').fill(catName);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify added category
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catName);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(catName);

    // Edit Category
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible();
    const catNameEdited = 'Automation_Edit_' + randomSuffix;
    const catInput = dialog.getByPlaceholder('Type Category');
    await catInput.fill(catNameEdited);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify edited category
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catNameEdited);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(catNameEdited);

    // Cancel Add Category
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    const tempCatCancel = 'CancelCat_' + randomSuffix;
    await dialog.getByPlaceholder('Type Category').fill(tempCatCancel);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify category cancel not added
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(tempCatCancel);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('text=No Data').first()).toBeVisible();

    // Cancel Edit Category
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catNameEdited);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible();
    await catInput.fill('Cancelled_' + randomSuffix);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify original category remains
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catNameEdited);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(catNameEdited);

    // Category Special Characters (Disallowed then Allowed)
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    const catSpecialDisallowed = 'Cat_@#$%-spec_' + randomSuffix;
    await dialog.getByPlaceholder('Type Category').fill(catSpecialDisallowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    const specErrorMsg = dialog.locator('.el-form-item__error');
    await expect(specErrorMsg).toContainText(/collection/i);

    const catSpecialAllowed = 'Cat-Special_Char_' + randomSuffix;
    const catInputSpec = dialog.getByPlaceholder('Type Category');
    await catInputSpec.fill(catSpecialAllowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify special character category
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(catSpecialAllowed);

    // Category Mandatory Fields
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Save' }).click();
    const errorMsg = dialog.locator('.el-form-item__error');
    await expect(errorMsg).toHaveText(/required/i);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Cleanup / Delete Category Special
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);

    // Delete Category Edit
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(catNameEdited);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);
  });

  // --- VARIANT CRUD ---
  test('Variant CRUD (Add, Edit, Cancel, Special characters, Mandatory fields)', async ({ page }) => {
    test.setTimeout(180000);
    // Category setup
    await page.goto('/product-category');
    await page.getByRole('button', { name: 'Add' }).first().click();
    const dialog = page.locator('.el-dialog');
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const setupCat = 'SetupCat_' + randomSuffix;
    await dialog.getByPlaceholder('Type Category').fill(setupCat);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Brand setup
    await page.goto('/product-brand');
    await page.getByRole('button', { name: 'Add' }).first().click();
    const setupBrand = 'SetupBrand_' + randomSuffix;
    await dialog.getByPlaceholder('Type Brand').fill(setupBrand);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Add Variant
    await page.goto('/product-jenis');
    await expect(page.getByRole('button', { name: 'Add' }).first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible({ timeout: 15000 });

    // Select Category
    await dialog.locator('.el-form-item', { hasText: 'Category' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupCat }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    // Select Brand
    await dialog.locator('.el-form-item', { hasText: 'Brand' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupBrand }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    const varName = 'Automation_' + randomSuffix;
    await dialog.getByPlaceholder('Type Variant').fill(varName);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify added Variant
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varName);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(varName);

    // Edit Variant
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible({ timeout: 15000 });
    const varNameEdited = 'Automation_Edit_' + randomSuffix;
    const varInput = dialog.getByPlaceholder('Type Variant');
    await varInput.fill(varNameEdited);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify edited Variant
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varNameEdited);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(varNameEdited);

    // Cancel Add Variant
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    const tempVarCancel = 'CancelVar_' + randomSuffix;
    await dialog.getByPlaceholder('Type Variant').fill(tempVarCancel);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify variant cancel not added
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(tempVarCancel);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('text=No Data').first()).toBeVisible();

    // Cancel Edit Variant
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varNameEdited);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await expect(dialog).toBeVisible();
    await varInput.fill('Cancelled_' + randomSuffix);
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Verify original variant remains
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varNameEdited);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(varNameEdited);

    // Variant Special Characters (Disallowed then Allowed)
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    // Select Category
    await dialog.locator('.el-form-item', { hasText: 'Category' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupCat }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    // Select Brand
    await dialog.locator('.el-form-item', { hasText: 'Brand' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupBrand }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);

    const varSpecialDisallowed = 'Var_@#$%-spec_' + randomSuffix;
    await dialog.getByPlaceholder('Type Variant').fill(varSpecialDisallowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    const specErrorMsg = dialog.locator('.el-form-item__error');
    await expect(specErrorMsg.first()).toContainText(/collection/i);

    const varSpecialAllowed = 'Var-Special_Char_' + randomSuffix;
    const varInputSpec = dialog.getByPlaceholder('Type Variant');
    await varInputSpec.fill(varSpecialAllowed);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Verify special character variant
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(varSpecialAllowed);

    // Variant Mandatory Fields
    await page.getByRole('button', { name: 'Add' }).first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Save' }).click();
    const errorMsgList = dialog.locator('.el-form-item__error');
    await expect(errorMsgList.first()).toBeVisible();
    await dialog.locator('button:has-text("Cancel")').click();
    await expect(dialog).toBeHidden();

    // Cleanup Variant Special
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varSpecialAllowed);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);

    // Cleanup Variant Edit
    await page.locator('input.el-input__inner[placeholder="Variant"]').fill(varNameEdited);
    await page.locator('input.el-input__inner[placeholder="Variant"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);

    // Cleanup Setup Category
    await page.goto('/product-category');
    await page.locator('input.el-input__inner[placeholder="Category"]').fill(setupCat);
    await page.locator('input.el-input__inner[placeholder="Category"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);

    // Cleanup Setup Brand
    await page.goto('/product-brand');
    await page.locator('input.el-input__inner[placeholder="Brand"]').fill(setupBrand);
    await page.locator('input.el-input__inner[placeholder="Brand"]').press('Enter');
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Delete' }).click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(2000);
  });

  // --- PRODUCT CRUD ---
  test('Product CRUD (Add, Edit, Cancel, Special characters, Mandatory fields)', async ({ page }) => {
    test.setTimeout(180000);
    // Set up unique category, brand, variant for Product
    // Category setup
    await page.goto('/product-category');
    await page.getByRole('button', { name: 'Add' }).first().click();
    const dialog = page.locator('.el-dialog');
    const randomSuffix = Math.random().toString(36).substring(2, 7) + Date.now();
    const setupCat = 'SetupCat_' + randomSuffix;
    await dialog.getByPlaceholder('Type Category').fill(setupCat);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Brand setup
    await page.goto('/product-brand');
    await page.getByRole('button', { name: 'Add' }).first().click();
    const setupBrand = 'SetupBrand_' + randomSuffix;
    await dialog.getByPlaceholder('Type Brand').fill(setupBrand);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Variant setup
    await page.goto('/product-jenis');
    await page.getByRole('button', { name: 'Add' }).first().click();
    // Select Category
    await dialog.locator('.el-form-item', { hasText: 'Category' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupCat }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    // Select Brand
    await dialog.locator('.el-form-item', { hasText: 'Brand' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: setupBrand }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    const setupVar = 'SetupVar_' + randomSuffix;
    await dialog.getByPlaceholder('Type Variant').fill(setupVar);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    // Add Product
    await page.goto('/manage-product');
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-product/, { timeout: 15000 });

    const expectedName = 'Automation_' + randomSuffix;
    const exCode = 'exCode_' + randomSuffix;

    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(exCode);
    await page.locator('.el-form-item').filter({ hasText: /^Name$/ }).locator('input').fill(expectedName);

    // Select Category
    await page.locator('.el-form-item', { hasText: 'Category' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupCat }).first().click();
    await page.waitForTimeout(1000);

    // Select Brand
    await page.locator('.el-form-item', { hasText: 'Brand' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupBrand }).first().click();
    await page.waitForTimeout(1000);

    // Select Variant
    await page.locator('.el-form-item', { hasText: 'Variant' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupVar }).first().click();
    await page.waitForTimeout(1000);

    // Size & Spec fields
    await page.locator('.el-form-item').filter({ hasText: /^Size$/ }).locator('input').fill('185/65R15');
    await page.locator('.el-form-item', { hasText: 'SectionWidth' }).locator('input').fill('185');
    await page.locator('.el-form-item', { hasText: 'AspectRatio' }).locator('input').fill('65');
    await page.locator('.el-form-item', { hasText: 'RimSize' }).locator('input').fill('15');
    await page.locator('.el-form-item', { hasText: 'LoadIndex' }).locator('input').fill('88');
    await page.locator('.el-form-item', { hasText: 'SpeedRating' }).locator('input').fill('H');
    await page.locator('.el-form-item', { hasText: 'TireTypeName' }).locator('input').fill('PCR');

    // Click Save
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Search and verify product
    await page.getByPlaceholder('Name / External Code').fill(exCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(expectedName);
    await expect(page.locator('tbody tr').first()).toContainText(exCode);

    // Edit Product
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await page.waitForTimeout(2000);
    const expectedNameEdited = 'Automation_Edit_' + randomSuffix;
    const nameInput = page.locator('.el-form-item').filter({ hasText: /^Name$/ }).locator('input');
    await nameInput.fill(expectedNameEdited);
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Verify edit in list
    await page.getByPlaceholder('Name / External Code').fill(exCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(expectedNameEdited);

    // Cancel Add Product
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-product/, { timeout: 15000 });
    const tempNameCancel = 'CancelProd_' + randomSuffix;
    await page.locator('.el-form-item').filter({ hasText: /^Name$/ }).locator('input').fill(tempNameCancel);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Verify cancel add product
    await page.getByPlaceholder('Name / External Code').fill(tempNameCancel);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('text=No Data').first()).toBeVisible();

    // Cancel Edit Product
    await page.getByPlaceholder('Name / External Code').fill(exCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await page.locator('tbody tr').first().getByRole('button', { name: 'Edit' }).click();
    await page.waitForTimeout(2000);
    await nameInput.fill('Cancelled_' + randomSuffix);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Verify cancel edit product (orig remains)
    await page.getByPlaceholder('Name / External Code').fill(exCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(expectedNameEdited);

    // Product Special Characters (Disallowed then Allowed)
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-product/, { timeout: 15000 });
    const specialNameDisallowed = 'Prod_@#$%-spec_' + randomSuffix;
    await page.locator('.el-form-item').filter({ hasText: /^Name$/ }).locator('input').fill(specialNameDisallowed);
    await page.getByRole('button', { name: 'Save' }).click();
    const prodSpecError = page.locator('.el-form-item__error');
    await expect(prodSpecError.first()).toBeVisible();

    const specialName = 'Prod-Special_Char_' + randomSuffix;
    const specialCode = 'exCode-Special_Char_' + randomSuffix;
    await page.locator('.el-form-item', { hasText: 'External Code' }).locator('input').fill(specialCode);
    
    const prodNameSpecInput = page.locator('.el-form-item').filter({ hasText: /^Name$/ }).locator('input');
    await prodNameSpecInput.fill(specialName);

    // Select Category
    await page.locator('.el-form-item', { hasText: 'Category' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupCat }).first().click();
    await page.waitForTimeout(1000);
    // Select Brand
    await page.locator('.el-form-item', { hasText: 'Brand' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupBrand }).first().click();
    await page.waitForTimeout(1000);
    // Select Variant
    await page.locator('.el-form-item', { hasText: 'Variant' }).locator('input').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item', { hasText: setupVar }).first().click();
    await page.waitForTimeout(1000);
    await page.locator('.el-form-item').filter({ hasText: /^Size$/ }).locator('input').fill('185/65R15');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Verify special character product
    await page.getByPlaceholder('Name / External Code').fill(specialCode);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first()).toContainText(specialName);

    // Product Mandatory Fields
    await page.getByRole('button', { name: 'Add' }).click();
    await page.waitForURL(/.*add-product/, { timeout: 15000 });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.el-form-item__error').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(/.*manage-product/, { timeout: 15000 });

    // Save test data for subsequent test files
    saveTestData('productName', expectedNameEdited);
    saveTestData('productCode', exCode);
    saveTestData('categoryName', setupCat);
    saveTestData('brandName', setupBrand);
    saveTestData('variantName', setupVar);
  });

  // --- SEARCH FILTERS AND RESET ---
  test('Cover Search filters (Brand, Category, Name, External Code) and Reset', async ({ page }) => {
    test.setTimeout(120000);
    await page.goto('/manage-product');
    await page.waitForTimeout(2000);

    const nameText = getTestData('productName');
    const exCodeText = getTestData('productCode');
    const brandText = getTestData('brandName');
    const categoryText = getTestData('categoryName');

    if (!nameText || !exCodeText || !brandText || !categoryText) {
      throw new Error('Test data from Product CRUD must be present to run Search filters test');
    }

    // 1. Search by Name
    await page.getByPlaceholder('Name / External Code').fill(nameText);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(1)).toHaveText(nameText);

    // Reset
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByPlaceholder('Name / External Code')).toHaveValue('');

    // 2. Search by External Code
    await page.getByPlaceholder('Name / External Code').fill(exCodeText);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(0)).toHaveText(exCodeText);

    // Reset
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);

    // 3. Search by Brand
    await page.locator('input[placeholder="Brand"]').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: brandText }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(3)).toHaveText(brandText);

    // Reset
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);

    // 4. Search by Category
    await page.locator('input[placeholder="Category"]').click();
    await page.waitForTimeout(1000);
    await page.locator('.el-select-dropdown__item').filter({ hasText: categoryText }).filter({ visible: true }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('tbody tr').first().locator('td').nth(2)).toHaveText(categoryText);

    // Reset
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(1000);
  });

  // --- EXCEL IMPORT / EXPORT ---
  test('Cover Excel Import/Export tests using store-4w-product-import.xlsx and invalid-file.xlsx', async ({ page }) => {
    test.setTimeout(120000);
    // Export test
    await page.goto('/manage-product');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('product');

    // Import success test
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.resolve('tests/fixtures/store-4w-product-import.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);

    // Import invalid file test
    await page.goto('/manage-product');
    await page.getByRole('button', { name: 'Import' }).click();
    await page.waitForTimeout(1000);

    const fileChooserPromiseInvalid = page.waitForEvent('filechooser');
    await page.locator('text=Select File').click();
    const fileChooserInvalid = await fileChooserPromiseInvalid;
    await fileChooserInvalid.setFiles(path.resolve('tests/fixtures/invalid-file.xlsx'));

    await page.locator('.el-dialog button:has-text("Upload")').click();
    await page.waitForTimeout(3000);
  });
});
