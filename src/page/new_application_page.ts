import type { Page } from '@playwright/test';
import { captureScreenshot } from '../util';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/ReservationRequests/Insert';

export async function runNewApplicationPage(page: Page): Promise<void> {
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 10_000,
  });
  void captureScreenshot(page, 'runNewApplicationPage').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });


  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const activityInput = page.locator('[id^="input-5"]');
  await activityInput.waitFor({ state: 'visible', timeout: 10_000 });
  await activityInput.click();

  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const dropdownOption = page.locator('div[role="option"]', { hasText: 'バドミントン' });
  await dropdownOption.first().waitFor({ state: 'visible', timeout: 10_000 });
  await dropdownOption.first().click();

  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const participantsInput = page.locator('[id^="input-６"]');
  await participantsInput.waitFor({ state: 'visible', timeout: 10_000 });
  await participantsInput.fill('20');

  const paymentButton = page.getByRole('button', { name: '支払方法へ' });
  await paymentButton.waitFor({ state: 'visible', timeout: 10_000 });
  await paymentButton.click({ force: true });
  // await new Promise(resolve => setTimeout(resolve, 11_000));
  await paymentButton.click();
}
