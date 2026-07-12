const { chromium } = require('@playwright/test');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    await page.goto('https://pos-dev.speedwork.id');
    await page.getByPlaceholder('Account').fill('adminmigration2w');
    await page.getByPlaceholder('Password').fill('W1234567');
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL(/.*dashboard.*/);

    await page.goto('https://pos-dev.speedwork.id/manage-product');
    await page.waitForTimeout(3000);

    // Search for 'FEDERAL'
    await page.locator('input[placeholder="Name / External Code"]').fill('FEDERAL');
    await page.locator('button:has-text("Search")').first().click();
    await page.waitForTimeout(3000);

    const rows = await page.evaluate(() => {
      const trs = Array.from(document.querySelectorAll('tbody tr'));
      return trs.map(tr => {
        const tds = Array.from(tr.querySelectorAll('td'));
        return tds.map(td => td.innerText.trim());
      });
    });
    console.log('Search results for FEDERAL:', rows);

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
}

run();
