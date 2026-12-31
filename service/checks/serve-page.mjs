// Serves the page on this computer, and nothing else of the project. Only this computer can reach it.
//
//   node service/checks/serve-page.mjs --port 8790 --service http://localhost:8791
//
// With --service the page plays online with that service. Without it the page is as it is in the project.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KINDS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const PAGE_FILE = /^\/(?:(?:index|guide)\.html|css\/[a-z-]+\.css|js\/[a-z-]+\.js)$/; // No other file of the project can be asked for.

function readOption(name, otherwise) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? otherwise : process.argv[index + 1];
}

const port = Number(readOption('port', 8790));
const service = readOption('service', null);
if (service !== null && !/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(service)) {
  console.error('The service has to be on this computer, such as http://localhost:8791.');
  process.exit(1);
}

async function readPageFile(file) {
  const text = await readFile(path.join(ROOT, file), 'utf8');
  if (file !== '/js/online-address.js' || service === null) return text;
  return text.replace(/ONLINE_ADDRESS = '[^']*'/, `ONLINE_ADDRESS = '${service}'`);
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = pathname === '/' ? '/index.html' : pathname;
  try {
    if (!PAGE_FILE.test(file)) throw new Error('Not a file of the page');
    const text = await readPageFile(file);
    response.writeHead(200, { 'content-type': KINDS[path.extname(file)], 'cache-control': 'no-store' });
    response.end(text);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => console.log(`The page is at http://localhost:${port}/ until you press Ctrl+C.`));
