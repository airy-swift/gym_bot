import type { Page } from '@playwright/test';
import { captureScreenshot, logEarlyReturn, throwLoggedError } from '../util';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/ReservationRequests/Insert';

export async function runNewApplicationPage(page: Page): Promise<void> {
  try {
    await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
      timeout: 10_000,
    });
  } catch (error) {
    console.warn('Failed to wapture screenshot (runNewApplicationPage):', error);
    logEarlyReturn('runNewApplicationPage', error instanceof Error ? error.message : String(error));
  }
  await page.waitForSelector('#fixedCotnentsWrapper', { state: 'hidden' });
  void captureScreenshot(page, 'runNewApplicationPage').catch((error) => {
    console.warn('Failed to capture screenshot (runNewApplicationPage):', error);
  });

  // await new Promise(resolve => setTimeout(resolve, 3_000));
  const sportInput = page.locator('input[role="combobox"][aria-controls]');
  await sportInput.first().waitFor({ state: 'visible', timeout: 10_000 });
  const targetInput = sportInput.first();
  await targetInput.click();
  await targetInput.fill('');
  await targetInput.type('バドミントン', { delay: 50 });

  const listId = await targetInput.getAttribute('aria-controls');
  if (!listId) {
    throwLoggedError('[runNewApplicationPage:No.4] 種目選択用のリストを取得できませんでした。');
  }

  const optionList = page.locator(`#${listId}`);
  await optionList.waitFor({ state: 'visible', timeout: 10_000 });
  const badmintonOption = optionList.locator('[role="option"]', { hasText: 'バドミントン' }).first();
  await badmintonOption.waitFor({ state: 'visible', timeout: 10_000 });
  await badmintonOption.click();

  // await new Promise(resolve => setTimeout(resolve, 3_000));
  // const participantsInput = page.locator('#input-55');
  await page.getByLabel('利用人数').fill('20');
  // await participantsInput.waitFor({ state: 'visible', timeout: 10_000 });
  // await participantsInput.fill('20');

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
