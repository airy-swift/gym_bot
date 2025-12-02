import type { Page } from '@playwright/test';
import { captureScreenshot, logEarlyReturn } from '../util';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/ReservationRequests/Insert';

export async function runNewApplicationPage(page: Page): Promise<void> {
  try {
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 10_000,
  });
  } catch (error) {
    console.warn('Failed to wapture screenshot (runNewApplicationPage):', error);
    logEarlyReturn('runNewApplicationPage', (error as Error).message);
  }
  void captureScreenshot(page, 'preRunNewApplicationPage').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });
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

  void captureScreenshot(page, 'runNewApplicationPage1').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });

  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const dropdownOption = page.locator('div[role="option"]', { hasText: 'バドミントン' });
  await dropdownOption.first().waitFor({ state: 'visible', timeout: 10_000 });
  await dropdownOption.first().click();

  void captureScreenshot(page, 'runNewApplicationPage2').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });
  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const participantsInput = page.locator('[id^="input-６"]');
  await participantsInput.waitFor({ state: 'visible', timeout: 10_000 });
  await participantsInput.fill('20');
  void captureScreenshot(page, 'runNewApplicationPage3').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });

  const paymentButton = page.getByRole('button', { name: '支払方法へ' });
  await paymentButton.waitFor({ state: 'visible', timeout: 10_000 });
  await paymentButton.click({ force: true });
  void captureScreenshot(page, 'runNewApplicationPage4').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });
  // await new Promise(resolve => setTimeout(resolve, 11_000));
  await paymentButton.click();
  void captureScreenshot(page, 'runNewApplicationPage5').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });
}
