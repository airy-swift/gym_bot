import dotenv from 'dotenv';
import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

import { runSearchPage } from './page/search_page';
import { runComparePage } from './page/compare_page';
import { runLoginPage } from './page/login_page';
import { runTimeSlotPage } from './page/time_slot_page';
import { runNewApplicationPage } from './page/new_application_page';
import { runPaymentTypePage } from './page/payment_type_page';
import { runConfirmationPage } from './page/confirmation_page';
import { runCancelPage } from './page/cancel_page';
import { promises as fs } from 'fs';
import path from 'path';

import { buildSearchUrl, captureScreenshot, formatJstTimestamp, sendLineNotification } from './util';

type ErrorWithScreenshot = Error & { screenshotPath?: string };

dotenv.config();

const HEADLESS = false;
const PRODUCTION_MODE = true;
const TEST_MODE = false;
const BASE_SEARCH_URL = PRODUCTION_MODE
  ? 'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=76&f%5B0%5D=011002_0202&f%5B1%5D=011002_0214&f%5B2%5D=011002_0217&f%5B3%5D=011002_0230&f%5B4%5D=011002_0231&f%5B5%5D=011002_0242&f%5B6%5D=011002_0285&f%5B7%5D=011002_0292&f%5B8%5D=011002_0302&f%5B9%5D=011002_0305&f%5B10%5D=011002_0330&f%5B11%5D=011002_0337&f%5B12%5D=011002_0338&f%5B13%5D=011002_0340&f%5B14%5D=011002_0341&f%5B15%5D=011002_0342&f%5B16%5D=011002_0344&f%5B17%5D=011002_0361&f%5B18%5D=011002_0366&f%5B19%5D=011002_0371&f%5B20%5D=011002_0391&pt%5B0%5D=2'
  : 'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=28';

const CANCEL_URL = 'https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index?t=1&p=1&s=10';
const SEARCH_URL = buildSearchUrl(BASE_SEARCH_URL);

// const SEARCH_URL =
//   'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=76&f%5B0%5D=011002_0202&f%5B1%5D=011002_0214&f%5B2%5D=011002_0217&f%5B3%5D=011002_0285&f%5B4%5D=011002_0292&f%5B5%5D=011002_0302&f%5B6%5D=011002_0305&f%5B7%5D=011002_0330&f%5B8%5D=011002_0337&f%5B9%5D=011002_0338&f%5B10%5D=011002_0340&f%5B11%5D=011002_0341&f%5B12%5D=011002_0342&f%5B13%5D=011002_0344&f%5B14%5D=011002_0361&f%5B15%5D=011002_0366&f%5B16%5D=011002_0371&f%5B17%5D=011002_0391&f%5B18%5D=011002_0230&f%5B19%5D=011002_0242&f%5B20%5D=011002_0231';

async function main() {
  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    browser = await chromium.launch({ headless: HEADLESS });
    const context = await browser.newContext();
    page = await context.newPage();
    let iterationCount = 0;

    await page.goto(CANCEL_URL, { waitUntil: 'domcontentloaded' });
    await runLoginPage(page);

    do {
      iterationCount += 1;
      console.log(`Main loop iteration: ${iterationCount}`);
      await new Promise((resolve) => setTimeout(resolve, 1_000));

      if (iterationCount % 10_000 === 0) {
        await sendLineNotification(`${iterationCount}回回したよ!`);
      }

      // const hasMelbourne = (await page.getByText('メルボルン').count()) > 0;
      // if (!hasMelbourne) {   
      //   await page.waitForURL((url) => url.toString().startsWith('https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index'), {
      //     timeout: 3_000,
      //   });
      
      //   const needsLogin = (await page.getByText('ログイン').count()) > 0;
      //   if (needsLogin) {
      //     await runLoginPage(page);
      //   }
      // }

      // const cancellations = await runCancelPage(page);
      const cancellations = <{text: string, date: string | null}[]>[];

      if (TEST_MODE) {
        throw new Error('timeoutError');
      }

      await page.goto(SEARCH_URL, { waitUntil: 'domcontentloaded' });
      const success = await runSearchPage(page);
      if (!success) {
        continue;
      }

      /// 結局複数走らせるとアクセスガードが入りそう？
      const slots = (await runComparePage(page, cancellations)).slice(0, 1);
      const baseUrl = page.url();
      const context = page.context();
      await Promise.all(
        slots.map(async (slots) => {
          const targetUrl = new URL(slots.href, baseUrl).toString();
          try {
          await page!.goto(targetUrl, { waitUntil: 'domcontentloaded' });
            await runTimeSlotPage(page!);
            await runNewApplicationPage(page!);
            await runPaymentTypePage(page!);

            if (PRODUCTION_MODE) {
              const result = await runConfirmationPage(page!); 
              if (result) {
                await sendLineNotification('予約取れたよ！\n' + slots.date + ' ' + slots.gym_name);
              }
            }
          } catch (error) {
            console.warn(`Failed to open availability link (${targetUrl}):`, error);
          }
        }),
      );

      await page.goto(SEARCH_URL, { waitUntil: 'domcontentloaded' });
    } while (PRODUCTION_MODE);
  } catch (error) {
    if (page) {
      try {
        const screenshotPath = await captureScreenshot(page, 'error');
        if (error && typeof error === 'object') {
          (error as ErrorWithScreenshot).screenshotPath = screenshotPath;
        }
      } catch (captureError) {
        console.warn('Failed to capture error screenshot:', captureError);
      }
    }
    throw error;
  } finally {
    await browser?.close();
  }
}

type PendingRecovery = {
  description: string;
  notify: boolean;
};

async function startBot() {
  let pendingRecovery: PendingRecovery | null = null;
  let attempts = 0;
  const errorDir = path.resolve(process.cwd(), 'errors');

  const describeError = (error: unknown): string => {
    if (error instanceof Error) {
      return `${error.name}: ${error.message}`;
    }
    return String(error);
  };

  const isTimeoutError = (error: unknown): boolean => {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return true;
    }
    return describeError(error).includes('TimeoutError');
  };

  while (attempts < 30) {
    attempts += 1;
    if (pendingRecovery) {
      if (pendingRecovery.notify) {
        await sendLineNotification(`復帰できたよ！\n${pendingRecovery.description}`);
      }
      pendingRecovery = null;
    }

    try {
      await main();
      break;
    } catch (error) {
      const description = describeError(error);
      console.error(`[${formatJstTimestamp()}] Room enumeration failed:`, error);

      const timestamp = formatJstTimestamp().replace(/[:\s]/g, '-');
      const errorPath = path.join(errorDir, `${timestamp}.txt`);
      const screenshotPath =
        error && typeof error === 'object' && 'screenshotPath' in error
          ? (error as ErrorWithScreenshot).screenshotPath
          : undefined;
      try {
        await fs.mkdir(errorDir, { recursive: true });
        const stack = error instanceof Error ? error.stack ?? '' : '';
        const content = [description, stack, screenshotPath ? `Screenshot: ${screenshotPath}` : '']
          .filter(Boolean)
          .join('\n');
        await fs.writeFile(errorPath, `${content}\n`);
      } catch (writeError) {
        console.warn('Failed to persist error log:', writeError);
      }

      if (!PRODUCTION_MODE) {
        await sendLineNotification(`復帰できなかったよ...\n${description}`);
        throw error;
      }

      pendingRecovery = {
        description,
        notify: !isTimeoutError(error),
      };
      console.log('Restarting main loop after failure...');
    }
  }

  await sendLineNotification('復帰できなかったよ...\n再起動試行が上限に到達しました。');
  throw new Error('Exceeded maximum restart attempts');
}

startBot().catch((error) => {
  console.error('Fatal failure while restarting main loop:', error);
  process.exit(1);
});
