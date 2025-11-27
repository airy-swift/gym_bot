import type { Page } from '@playwright/test';
import { promises as fs } from 'fs';
import path from 'path';

const TARGET_URL = 'https://yoyaku.harp.lg.jp/sapporo/FacilityAvailability/Comparison';
const DATE_PATTERN = /(\d+)月(\d+)日/;

type CancellationEntry = { text: string; date: string | null };
type AvailabilityResult = { href: string; gym_name: string; date: string };

const LOG_FILE_PATH = path.resolve(process.cwd(), 'log.txt');

async function prependAvailabilityLog(entries: string[]): Promise<void> {
  if (entries.length === 0) {
    return;
  }
  const payload = `${entries.join('\n')}\n`;
  try {
    const existing = await fs.readFile(LOG_FILE_PATH, 'utf8');
    const nextContent = existing ? `${payload}${existing}` : payload;
    await fs.writeFile(LOG_FILE_PATH, nextContent, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      await fs.writeFile(LOG_FILE_PATH, payload, 'utf8');
      return;
    }
    throw error;
  }
}

export async function runComparePage(
  page: Page,
  cancellations: CancellationEntry[],
): Promise<AvailabilityResult[]> {
  await page.waitForURL((url) => url.toString().startsWith(TARGET_URL), {
    timeout: 10_000,
  });

  // ダイアログ回避
  const skipButton = page.getByText('スキップ');
  if ((await skipButton.count()) > 0) {
    await skipButton.click();
  }

  const locator = page.locator('a', { hasText: /\d+月\d+日.*利用可能/ });
  await locator.first().waitFor({ state: 'attached', timeout: 10_000 });

  const handles = await locator.elementHandles();
  const year = new Date().getFullYear();
  const availabilityDates: string[] = [];
  const results: AvailabilityResult[] = [];

  const jstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  jstNow.setHours(0, 0, 0, 0);
  const threshold = new Date(jstNow);
  threshold.setDate(threshold.getDate() + 8);
  const thresholdTime = Date.UTC(
    threshold.getFullYear(),
    threshold.getMonth(),
    threshold.getDate(),
  );

  const normalizeLabel = (value?: string | null) => {
    if (!value) {
      return '';
    }
    const compact = value.replace(/\s+/g, ' ').trim();
    const [head] = compact.split(' ');
    return head ?? compact;
  };

  for (const handle of handles) {
    const title = (await handle.getAttribute('title')) ?? (await handle.innerText());
    const match = title.match(DATE_PATTERN);
    if (!match) {
      continue;
    }
    const [, monthStr, dayStr] = match;
    const month = Number(monthStr);
    const day = Number(dayStr);
    if (Number.isNaN(month) || Number.isNaN(day)) {
      continue;
    }
    const candidateTime = Date.UTC(year, month - 1, day);
    if (candidateTime < thresholdTime) {
      continue;
    }

    const isoDate = `${year}-${monthStr.padStart(2, '0')}-${dayStr.padStart(2, '0')}`;
    const facilityLabel =
      (await handle.evaluate((node) => {
        const currentRow = (node as HTMLElement).closest('tr');
        let candidate: Element | null = currentRow?.previousElementSibling ?? null;

        while (candidate) {
          if (candidate instanceof HTMLElement && candidate.tagName.toLowerCase() === 'tr') {
            const cells = candidate.querySelectorAll('td');
            if (cells.length === 1) {
              const anchor = cells[0].querySelector('a');
              const text = anchor?.textContent?.trim();
              if (text) {
                return text;
              }
            }
          }
          candidate = candidate.previousElementSibling;
        }

        return null;
      })) ?? 'UNKNOWN_FACILITY';
    const normalizedLabel = normalizeLabel(facilityLabel) || 'UNKNOWN_FACILITY';

    const hasCancellation = cancellations.some(
      (entry) => entry.date === isoDate && normalizeLabel(entry.text) === normalizedLabel,
    );
    if (hasCancellation) {
      console.log(`Skipping ${normalizedLabel} on ${isoDate} because it matches a cancellation.`);
      continue;
    }

    availabilityDates.push(isoDate);

    const href = await handle.getAttribute('href');
    if (href) {
      results.push({ href, gym_name: normalizedLabel, date: isoDate });
    }
  }

  console.log('利用可能日 (ISO):', availabilityDates);
  const latestEntries = results.map((entry) => `${entry.date} ${entry.href}`);
  void prependAvailabilityLog(latestEntries).catch((error) => {
    console.warn('Failed to update availability log file:', error);
  });

  return results;
}
