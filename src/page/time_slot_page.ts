import type { Page } from '@playwright/test';
import { captureScreenshot } from '../util';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/FacilityAvailability/Index';

export async function runTimeSlotPage(page: Page): Promise<void> {
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 10_000,
  });
  void captureScreenshot(page, 'runTimeSlotPage').catch((error) => {
    console.warn('Failed to capture screenshot (runTimeSlotPage):', error);
  });

  const skipButton = page.getByText('スキップ');
  let found = false;
  await skipButton.first()
    .waitFor({ state: 'visible', timeout: 2_000 })
    .then(() => { found = true; })
    .catch(() => { /* 出なかっただけ */ });
  if (found) {
    await skipButton.first().click();
  }

  // 出たり出なかったりする可能性が高いので、タイムアウト時は握りつぶす
  const overlayScrim = page.locator('.v-overlay__scrim');
  await overlayScrim.first()
    .waitFor({ state: 'hidden', timeout: 5_000 })
    .catch(() => {
    });

  const timeSlotButtons = page.locator('button', { hasText: /\d+時.*\d+時.*利用可能/ });
  await timeSlotButtons.first().waitFor({ state: 'attached', timeout: 10_000 });

  const count = await timeSlotButtons.count();
  if (count === 0) {
    console.log('No time slot buttons were found.');
    return;
  }

  await Promise.all(
    Array.from({ length: count }, (_, index) => timeSlotButtons.nth(index).click()),
  );

  const confirmButton = page.locator('span', { hasText: '確認' }).first();
  await confirmButton.waitFor({ state: 'visible', timeout: 10_000 });
  await confirmButton.click();

  const applyButton = page.locator('span', { hasText: '予約申込へ' }).first();
  await applyButton.waitFor({ state: 'visible', timeout: 10_000 });
  await applyButton.click();
}
