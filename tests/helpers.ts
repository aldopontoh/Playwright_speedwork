import fs from 'fs';
import path from 'path';

const dataFilePath = path.resolve(__dirname, 'test-data.json');

export function saveTestData(key: string, value: any) {
  let data: Record<string, any> = {};
  if (fs.existsSync(dataFilePath)) {
    try {
      data = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
    } catch (e) {
      data = {};
    }
  }
  data[key] = value;
  fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
}

export function getTestData(key: string): any {
  if (fs.existsSync(dataFilePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
      return data[key];
    } catch (e) {
      return null;
    }
  }
  return null;
}

export async function getOrCreateStableProduct(page: any): Promise<{ code: string, name: string }> {
  // Check if we already have it in test data
  const existingCode = getTestData('stableProductCode');
  const existingName = getTestData('stableProductName');
  if (existingCode && existingName) {
    return { code: existingCode, name: existingName };
  }

  // Otherwise, scan the product list page
  await page.goto('/manage-product');
  await page.waitForTimeout(3000);

  let foundProduct: { code: string, name: string } | null = null;
  let pageNum = 1;

  while (pageNum <= 25) {
    const rows = await page.evaluate(() => {
      const trs = Array.from(document.querySelectorAll('tbody tr'));
      return trs.map(tr => {
        const tds = Array.from(tr.querySelectorAll('td'));
        return {
          code: tds[1] ? tds[1].innerText.trim() : '',
          name: tds[2] ? tds[2].innerText.trim() : ''
        };
      });
    });

    for (const row of rows) {
      if (row.name && !row.name.toLowerCase().includes('automation') && !row.name.toLowerCase().includes('pricerule') && row.code) {
        foundProduct = row;
        break;
      }
    }

    if (foundProduct) {
      break;
    }

    const nextBtn = page.locator('button.btn-next');
    const isDisabled = await nextBtn.getAttribute('disabled');
    if (isDisabled !== null) {
      break;
    }

    await nextBtn.click();
    await page.waitForTimeout(2000);
    pageNum++;
  }

  if (foundProduct) {
    saveTestData('stableProductCode', foundProduct.code);
    saveTestData('stableProductName', foundProduct.name);
    return foundProduct;
  }

  // Fallback to a default product if none found
  const fallback = { code: 'asd213', name: 'ban testing' };
  saveTestData('stableProductCode', fallback.code);
  saveTestData('stableProductName', fallback.name);
  return fallback;
}

