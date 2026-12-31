// Makes the copy of the page that the trial gives out, with the address of the trial in it. (NFR93.1)
//
//   node service/checks/copy-page.mjs --address https://board-game-online-trial.<name>.workers.dev
//
// The copy is in service/.wrangler/trial-page, which git ignores. The page of the project stays as it is.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const COPY = path.join(ROOT, 'service', '.wrangler', 'trial-page');
const ADDRESS_FILE = path.join(COPY, 'js', 'online-address.js');

const address = process.argv[process.argv.indexOf('--address') + 1];
if (!process.argv.includes('--address') || !/^https:\/\/board-game-online-trial\.[a-z0-9-]+\.workers\.dev$/.test(address)) {
  console.error('Give the address of the trial: --address https://board-game-online-trial.<name>.workers.dev');
  process.exit(1);
}

await rm(COPY, { recursive: true, force: true });
await mkdir(COPY, { recursive: true });
for (const part of ['index.html', 'guide.html', 'css', 'js']) await cp(path.join(ROOT, part), path.join(COPY, part), { recursive: true });
const text = await readFile(ADDRESS_FILE, 'utf8');
const changed = text.replace(/ONLINE_ADDRESS = '[^']*'/, `ONLINE_ADDRESS = '${address}'`);
if (changed === text) throw new Error('js/online-address.js does not look as expected');
await writeFile(ADDRESS_FILE, changed);
console.log(`The copy is in ${COPY}, and plays online with ${address}.`);
