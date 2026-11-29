// Re-takes the README's screenshots (docs/images/) from Storybook stories,
// which use made-up calendars, so nothing personal ends up in the repo.
// Usage: pnpm storybook   (in another terminal), then: pnpm screenshots
// Browser: SLATE_BROWSER, default the first Chromium-based browser found.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const STORYBOOK = process.env.SLATE_STORYBOOK ?? 'http://127.0.0.1:6006';
const OUT = 'docs/images';

// name, story id, window size, device scale (0.5 halves the pixels of a 1080×1920 kiosk)
const SHOTS = [
  ['kiosk-docked', 'dashboard-full-kiosk--default', [1080, 1920], 0.5],
  ['kiosk-floating', 'dashboard-full-kiosk--floating', [1080, 1920], 0.5],
  ['kiosk-busy', 'dashboard-full-kiosk--very-busy', [1080, 1920], 0.5],
  ['weather-icons', 'weather-icons--gallery&args=compare:!false;animated:!false', [1100, 540], 1],
];

const CANDIDATES = [
  process.env.SLATE_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
];
const browser = CANDIDATES.find((p) => p && existsSync(p));
if (!browser) {
  console.error('No Chromium-based browser found. Set SLATE_BROWSER to its path.');
  process.exit(1);
}
try {
  await fetch(STORYBOOK);
} catch {
  console.error(`Storybook isn't running at ${STORYBOOK}. Start it with: pnpm storybook`);
  process.exit(1);
}

await mkdir(OUT, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'slate-shots-'));
try {
  for (const [name, story, [width, height], scale] of SHOTS) {
    const file = resolve(OUT, `${name}.png`);
    await rm(file, { force: true });
    execFile(browser, [
      '--headless=new',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--hide-scrollbars',
      `--window-size=${width},${height}`,
      `--force-device-scale-factor=${scale}`,
      // Lets fonts, icons and the first layout pass settle before the capture.
      '--virtual-time-budget=8000',
      `--screenshot=${file}`,
      `${STORYBOOK}/iframe.html?id=${story}&viewMode=story`,
    ]);
    // Some browsers' launchers return before the capture is written.
    let size = 0;
    for (let i = 0; i < 40 && !size; i++) {
      await sleep(500);
      size = await stat(file).then((s) => s.size, () => 0);
    }
    if (!size) throw new Error(`${name}: no screenshot was written`);
    console.log(`${OUT}/${name}.png  ${Math.round(size / 1024)} kB`);
  }
} finally {
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
