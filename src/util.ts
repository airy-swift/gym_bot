import type { Page } from '@playwright/test';
import { promises as fs } from 'fs';
import path from 'path';
import { PRODUCTION_MODE } from './main';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'screenshots');

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const computeDateRange = (): { start: string; end: string } => {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() + 5);
  const endDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  return {
    start: formatDate(startDate),
    end: formatDate(endDate),
  };
};

export const formatJstTimestamp = (): string => {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return now.toISOString().replace('T', ' ').replace('Z', '');
};

const sanitizeLabel = (value: string): string => value.replace(/[^a-z0-9-_]/gi, '_');

export const captureScreenshot = async (page: Page, label = 'screenshot'): Promise<string> => {
  const shotLabel = PRODUCTION_MODE ? label : `debug_${label}`;
  await fs.mkdir(SCREENSHOT_DIR, { recursive: true });
  const timestamp = formatJstTimestamp().replace(/[:\s]/g, '-');
  const fileName = `${sanitizeLabel(shotLabel)}_${timestamp}.png`;
  const filePath = path.join(SCREENSHOT_DIR, fileName);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
};

export const logEarlyReturn = async (context: string, description: string): Promise<void> => {
  const errorDir = path.resolve(process.cwd(), 'errors');
  const timestamp = formatJstTimestamp().replace(/[:\s]/g, '-');
  const fileName = `${timestamp}_${sanitizeLabel(context || 'context')}_info.txt`;
  const filePath = path.join(errorDir, fileName);
  const payload = [`Context: ${context}`, `Description: ${description}`]
    .filter(Boolean)
    .join('\n');
  try {
    await fs.mkdir(errorDir, { recursive: true });
    await fs.writeFile(filePath, `${payload}\n`, 'utf8');
  } catch (error) {
    console.warn('Failed to persist early return log:', error);
  }
};

export function throwLoggedError(message: string): never {
  logEarlyReturn('throwLoggedError', message);
  throw new Error(message);
}

export const buildSearchUrl = (baseSearchUrl: string): string => {
  const { start, end } = computeDateRange();
  const url = new URL(baseSearchUrl);
  url.searchParams.set('usd', start);
  url.searchParams.set('ued', end);
  return url.toString();
};

export const sendLineNotification = async (text: string): Promise<void> => {
  if (!PRODUCTION_MODE) {
    return;
  }
  const url = 'https://api.line.me/v2/bot/message/push';
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${'AH0b2h8vrlknqLMk4X/FLjmbAMGxd6u3Xhkeat36PUcCSvCQ4DBEV1HfOEOtJ7qEBS4slZhaeuKsE+iJlLxtPozGN1RFXaomAsuVkBd2HRL4z2SjYRrECTA3EquZ8hOT0d14X3Kmd9AxPzS8zFSZewdB04t89/1O/w1cDnyilFU='}`,
  };
  const body = {
    to: 'Ua90a4bb44681d318279eab45d9269b87',
    messages: [
      {
        type: 'text',
        text,
      },
    ],
  };
  let attempt = 0;
  let lastError: Error | null = null;
  while (attempt < 10) {
    attempt += 1;
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (!resp.ok) {
        const respBody = await resp.text();
        throw new Error(`LINE push failed (${resp.status}): ${respBody}`);
      }
      return;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt >= 10) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  if (lastError) {
    throw lastError;
  }
};

export async function waitForTutorial(page: Page): Promise<void> {
  await page.waitForSelector('#fixedCotnentsWrapper', { state: 'hidden' });
  const skipButton = page.getByText('スキップ');
  let found = false;
  await skipButton.first()
    .waitFor({ state: 'visible', timeout: 2_000 })
    .then(() => { found = true; })
    .catch(() => { /* 出なかっただけ */ });
  if (found) {
    await skipButton.first().click();
  }
  await page.waitForSelector('#fixedCotnentsWrapper', { state: 'hidden' });
}
