import { promises as fs } from 'fs';
import path from 'path';

const workspaceRoot = process.cwd();
const errorsDir = path.join(workspaceRoot, 'errors');
const screenshotsDir = path.join(workspaceRoot, 'screenshots');

const removeEntries = async (dir, shouldDelete) => {
  try {
    const entries = await fs.readdir(dir);
    await Promise.all(
      entries.map(async (entry) => {
        if (!shouldDelete(entry)) {
          return;
        }
        const target = path.join(dir, entry);
        await fs.rm(target, { recursive: true, force: true });
      }),
    );
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return;
    }
    throw error;
  }
};

const emptyErrorsDir = () => removeEntries(errorsDir, () => true);
const removeErrorAndDebugScreenshots = () =>
  removeEntries(screenshotsDir, (entry) => entry.startsWith('error') || entry.startsWith('debug_'));

async function main() {
  await Promise.all([emptyErrorsDir(), removeErrorAndDebugScreenshots()]);
  console.log('Cleared errors and error*/debug_* screenshots.');
}

main().catch((error) => {
  console.error('Failed to clear artifacts:', error);
  process.exit(1);
});
