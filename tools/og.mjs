// Render tools/og.html to public/og.png (2400x1260) with a local headless
// Chrome. Run by hand when the share image should change; the build does not
// call it, so a missing browser never breaks a deploy.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = resolve(fileURLToPath(import.meta.url), '../..');
const chrome = process.env.CHROME || 'google-chrome';
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files',
  '--window-size=1200,630', '--force-device-scale-factor=2',
  '--virtual-time-budget=3000',
  `--screenshot=${resolve(root, 'public/og.png')}`,
  `file://${resolve(root, 'tools/og.html')}`,
], { stdio: 'inherit' });
