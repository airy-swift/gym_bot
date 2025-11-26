import dotenv from 'dotenv';
import { chromium } from '@playwright/test';

import { runSearchPage } from './page/search_page';
import { runComparePage } from './page/compare_page';
import { runLoginPage } from './page/login_page';
import { runTimeSlotPage } from './page/time_slot_page';
import { runNewApplicationPage } from './page/new_application_page';
import { runPaymentTypePage } from './page/payment_type_page';
import { runConfirmationPage } from './page/confirmation_page';
import { runCancelPage } from './page/cancel_page';

dotenv.config();

const HEADLESS = false;
const PRODUCTION_MODE = true;
const BASE_SEARCH_URL = PRODUCTION_MODE ? 
    'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=76&f%5B0%5D=011002_0202&f%5B1%5D=011002_0214&f%5B2%5D=011002_0217&f%5B3%5D=011002_0230&f%5B4%5D=011002_0231&f%5B5%5D=011002_0242&f%5B6%5D=011002_0285&f%5B7%5D=011002_0292&f%5B8%5D=011002_0302&f%5B9%5D=011002_0305&f%5B10%5D=011002_0330&f%5B11%5D=011002_0337&f%5B12%5D=011002_0338&f%5B13%5D=011002_0340&f%5B14%5D=011002_0341&f%5B15%5D=011002_0342&f%5B16%5D=011002_0344&f%5B17%5D=011002_0361&f%5B18%5D=011002_0366&f%5B19%5D=011002_0371&f%5B20%5D=011002_0391&pt%5B0%5D=2' 
    : 'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=28';


function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeDateRange(): { start: string; end: string } {
  const today = new Date();

  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() + 8);

  const endDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);

  return {
    start: formatDate(startDate),
    end: formatDate(endDate),
  };
}

function buildSearchUrl(): string {
  const { start, end } = computeDateRange();
  const url = new URL(BASE_SEARCH_URL);
  url.searchParams.set('usd', start);
  url.searchParams.set('ued', end);

  return url.toString();
}

const CANCEL_URL = 'https://yoyaku.harp.lg.jp/sapporo/RequestStatuses/Index?t=1&p=1&s=10';
const SEARCH_URL = buildSearchUrl();

// const SEARCH_URL =
//   'https://yoyaku.harp.lg.jp/sapporo/FacilitySearch/Index/?u%5B0%5D=76&f%5B0%5D=011002_0202&f%5B1%5D=011002_0214&f%5B2%5D=011002_0217&f%5B3%5D=011002_0285&f%5B4%5D=011002_0292&f%5B5%5D=011002_0302&f%5B6%5D=011002_0305&f%5B7%5D=011002_0330&f%5B8%5D=011002_0337&f%5B9%5D=011002_0338&f%5B10%5D=011002_0340&f%5B11%5D=011002_0341&f%5B12%5D=011002_0342&f%5B13%5D=011002_0344&f%5B14%5D=011002_0361&f%5B15%5D=011002_0366&f%5B16%5D=011002_0371&f%5B17%5D=011002_0391&f%5B18%5D=011002_0230&f%5B19%5D=011002_0242&f%5B20%5D=011002_0231';

async function main() {
  const browser = await chromium.launch({ headless: HEADLESS });
  const context = await browser.newContext();
  const page = await context.newPage();
  let iterationCount = 0;


  await page.goto(CANCEL_URL, { waitUntil: 'domcontentloaded' });
  await runLoginPage(page);

  
  do {
    iterationCount += 1;
    console.log(`Main loop iteration: ${iterationCount}`);

    const cancellations = await runCancelPage(page);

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
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
          await runTimeSlotPage(page);
          await runNewApplicationPage(page);
          await runPaymentTypePage(page);
          const result = await runConfirmationPage(page);
          if (result) {
            await sendLineNotification('予約取れたよ！\n' + slots.date + ' ' + slots.gym_name);
          }
        } catch (error) {
          console.warn(`Failed to open availability link (${targetUrl}):`, error);
        }
      }),
    );

    await page.goto(SEARCH_URL, { waitUntil: 'domcontentloaded' });

    if (iterationCount % 10 === 0) {
      console.log('Pausing main loop for 3 seconds.');
      await new Promise((resolve) => setTimeout(resolve, 3_000));
    }
  } while (PRODUCTION_MODE);

  // await browser.close();
}

main().catch((error) => {
  console.error('Room enumeration failed:', error);

  sendLineNotification('予約処理が終わっちゃったよ！\n' + error);
  process.exit(1);
});


async function sendLineNotification(text: string): Promise<void> {
  const url = "https://api.line.me/v2/bot/message/push";
  
  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${'AH0b2h8vrlknqLMk4X/FLjmbAMGxd6u3Xhkeat36PUcCSvCQ4DBEV1HfOEOtJ7qEBS4slZhaeuKsE+iJlLxtPozGN1RFXaomAsuVkBd2HRL4z2SjYRrECTA3EquZ8hOT0d14X3Kmd9AxPzS8zFSZewdB04t89/1O/w1cDnyilFU='}`,
  };

  const body = {
    to: 'Ua90a4bb44681d318279eab45d9269b87',
    messages: [
      {
        type: "text",
        text: text,
      },
    ],
  };

  const resp = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`LINE push failed (${resp.status}): ${body}`);
  }
}
