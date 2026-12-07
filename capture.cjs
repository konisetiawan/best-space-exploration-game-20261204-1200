'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = __dirname;
const SHOTS = path.join(ROOT, 'screenshots');
const LIMIT = 256 * 1024;
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function startServer() {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    const file = path.resolve(ROOT, '.' + decodeURIComponent(pathname));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(file, (err, body) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }
      const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      res.end(body);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function saveShot(page, name) {
  const file = path.join(SHOTS, name);
  await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
  const bytes = fs.statSync(file).size;
  console.log(`${name}: ${bytes} bytes`);
  if (bytes >= LIMIT) {
    console.warn(`WARNING: ${name} is ${bytes} bytes (>= 256 KiB)`);
  }
}

async function run() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer();
  const { port } = server.address();
  let browser;
  try {
    browser = await chromium.launch({ args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://127.0.0.1:${port}/game/index.html`);
    await page.waitForSelector('canvas');
    await page.waitForFunction(() => Boolean(window.__trawler));
    await sleep(600);

    await page.keyboard.press('Enter');
    await page.mouse.click(640, 360);
    await sleep(2500);
    await saveShot(page, '1-cover.jpg');

    const presets = [
      ['scan', '2-scan.jpg'],
      ['hazard', '3-hazard.jpg'],
      ['victory', '4-victory.jpg'],
    ];
    for (const [preset, name] of presets) {
      await page.evaluate((p) => window.__trawler.shot(p), preset);
      await sleep(500);
      await saveShot(page, name);
    }
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    console.log('capture done');
  }
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
