import type { Page } from '@playwright/test';
import { captureScreenshot, logEarlyReturn } from '../util';

const URL = 'https://yoyaku.harp.lg.jp/sapporo/Login';

export async function runLoginPage(page: Page): Promise<void> {
  const loginBtn = page.getByRole('link', { name: 'ログインする' });
  try {
    await loginBtn.waitFor({ timeout: 5_000 }); // 要素が表示されるまで待つ
    await loginBtn.click();
  } catch {
    console.log('Login button not found; continuing without login.');
    return;
  }


  await page.waitForURL(url => url.toString().startsWith(URL), {
    timeout: 10_000,
  });

  await page.fill('#input-21', process.env.USER_ID ?? '');
  await page.fill('#input-25', process.env.PASSWORD ?? '');
  
  await page.getByRole('button', { name: 'ログイン', exact: true }).click();
}
