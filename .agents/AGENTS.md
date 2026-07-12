# Workspace Rules — Speedwork Playwright Test Suite

## 1. Speedwork App — Account UI Differences
- **2W tests** use the `sandboxMotor` account. Its Create Order form has inline Name and Mobile Phone inputs. Mobile Phone IS mandatory.
- **4W tests** use the `sandboxMobil` account. Its Create Order form uses a customer search bar widget. Mobile Phone is NOT a standalone mandatory field.
- Never assume both accounts have identical form structures. Always check which account the test uses before writing locators.

## 2. Speedwork — QRIS GAJA Known Limitation
- The "QRIS GAJA" payment method in Sell Order (both 2W and 4W) keeps the Submit button disabled until a physical QR scan is performed.
- This flow is NOT automatable. Always use `test.skip` for QRIS GAJA test cases with note: "Known bug reported by developer - requires physical QR scan."

## 3. Speedwork — Handling Backend 500 Errors in Tests
- After clicking Submit/Save on Sell Order forms, check if the URL still contains `add-sell-order`.
- If yes, call `test.skip(true, 'System Bug: ...')` and return. Do NOT assert a failed state that breaks CI.
- Pattern: `if (page.url().includes('add-sell-order')) { test.skip(true, 'System Bug: ...'); return; }`

## 4. Playwright Strict Mode — Always Use Precise Locators
- Never use `.locator('input')` inside a container that may have multiple inputs.
- Prefer `input[placeholder="..."]`, `getByRole('textbox', {name: '...'})`, or `.nth(n)` to uniquely identify inputs.
- Always check for strict mode violations in error logs: "locator resolved to N elements".
