import type { Page } from '@playwright/test';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index';

export async function runCancelPage(page: Page): Promise<Array<{ text: string; date: string | null }>> {
  await new Promise(resolve => setTimeout(resolve, 1_000));

  // 画面が飛ぶので再アクセス
  await page.goto('https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index?t=1&p=1&s=60', { waitUntil: 'domcontentloaded' });
  
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 3_000,
  });

  const listItems = page.locator('div[role="list"] div[role="listitem"]');
  await listItems.first().waitFor({ state: 'attached', timeout: 10_000 });

  const itemsCount = await listItems.count();
  if (itemsCount === 0) {
    console.log('No cancellation items found.');
    return [];
  }

  const results: Array<{ text: string; date: string | null }> = [];

  for (let index = 0; index < itemsCount; index += 1) {
    const item = listItems.nth(index);
    const linkTextRaw = (await item.locator('a').innerText()).replace(/\s+/g, ' ').trim();
    const linkText = linkTextRaw.split(' ')[1] ?? linkTextRaw;

    const datetimeAttr = await item.locator('time').first().getAttribute('datetime');
    let dateOnly: string | null = null;
    if (datetimeAttr) {
      const match = datetimeAttr.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, year, month, day] = match;
        dateOnly = `${year}-${month}-${day}`;
      }
    }

    results.push({ text: linkText, date: dateOnly });
  }
  https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index?t=1&p=1&s=10
  console.log('Cancellation entries:', results);
  return results;
}
