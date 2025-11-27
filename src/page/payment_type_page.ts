import type { Page } from '@playwright/test';
import { captureScreenshot } from '../util';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/ReservationRequests/InsertPayment';

export async function runPaymentTypePage(page: Page): Promise<void> {
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 10_000,
  });
  void captureScreenshot(page, 'runPaymentTypePage').catch((error) => {
    console.warn('Failed to capture screenshot (runPaymentTypePage):', error);
  });

  const confirmButton = page.locator('span', { hasText: '確認' }).first();
  await confirmButton.waitFor({ state: 'visible', timeout: 10_000 });
  await confirmButton.click();
}
