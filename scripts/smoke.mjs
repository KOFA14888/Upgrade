/* End-to-end smoke test for the built UPCASE app (puppeteer). */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer';

const ROOT = path.resolve('dist');
const PORT = 4192;

const server = http.createServer(async (req, res) => {
  try {
    let url = req.url.split('?')[0];
    if (url === '/') url = '/index.html';
    const data = await readFile(path.join(ROOT, url));
    res.writeHead(200, { 'content-type': url.endsWith('.html') ? 'text/html' : 'application/octet-stream' });
    res.end(data);
  } catch {
    const index = await readFile(path.join(ROOT, 'index.html'));
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(index);
  }
});
await new Promise((r) => server.listen(PORT, r));
console.log('serving dist on', PORT);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

const pageErrors = [];
const consoleErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickBy(re, opts = {}) {
  const pattern = re.source || re;
  const flags = re.flags || 'i';
  const result = await page.evaluate(
    ({ pattern, flags, last }) => {
      const rx = new RegExp(pattern, flags.includes('i') ? flags : flags + 'i');
      const btns = [...document.querySelectorAll('button')].filter((b) => {
        const visible = !!(b.offsetParent || b.getClientRects().length);
        return visible && !b.disabled && rx.test((b.textContent || '').replace(/\s+/g, ' ').trim());
      });
      const b = last ? btns[btns.length - 1] : btns[0];
      if (!b) return { ok: false, candidates: [...document.querySelectorAll('button')].map((x) => (x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, 40) };
      b.scrollIntoView({ block: 'center' });
      b.click();
      return { ok: true, text: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80), matches: btns.length };
    },
    { pattern, flags, last: !!opts.last },
  );
  if (!result.ok) throw new Error(`button not found: ${pattern}\nAvailable: ${result.candidates.join(' | ')}`);
  console.log('clicked:', result.text, `(${result.matches} match${result.matches > 1 ? 'es' : ''})`);
  await sleep(opts.wait ?? 500);
  return result;
}
async function shot(name) {
  await page.screenshot({ path: `shots/${name}.png` });
  console.log('shot', name);
}

try {
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 30000 });
  await sleep(4500);
  await shot('01-home');
  await page.evaluate(() => document.querySelector('#case-grid')?.scrollIntoView({ block: 'start' }));
  await sleep(700);
  await shot('01b-case-grid');

  const check = await page.evaluate(() => ({
    brand: document.body.textContent.includes('UPCASE'),
    eco: document.body.textContent.includes('Eco Round'),
    cards: [...document.querySelectorAll('button')].filter((b) => /open/i.test(b.textContent) && /\$\d/.test(b.textContent)).length,
    skins: document.images.length,
  }));
  console.log('home check:', check);
  if (!check.brand || !check.eco || check.cards < 15) throw new Error('home render missing content');

  // open Eco Round case
  await clickBy(/eco round/);
  await sleep(900);
  await shot('02-case-modal');
  await clickBy(/^open 1 ·/);
  console.log('spinning eco reel...');
  await sleep(7800);
  await shot('03-case-result');
  const resultOk = await page.evaluate(() => document.body.textContent.includes('Sell all'));
  console.log('result bar:', resultOk);
  if (!resultOk) throw new Error('case result bar missing');
  await clickBy(/keep & close/);
  await sleep(700);

  // deposit + promo via header balance button
  await page.click('button[title="Balance & deposit"]');
  await sleep(800);
  await shot('04-deposit');
  await clickBy(/CS2FREE/);
  await sleep(800);
  await shot('04b-promo');
  const promoToast = await page.evaluate(() => document.body.textContent.includes('CS2FREE activated'));
  console.log('promo toast:', promoToast);
  await page.keyboard.press('Escape');
  await sleep(500);

  // upgrader
  await clickBy(/^upgrader$/);
  await sleep(1600);
  await shot('05-upgrader');
  const wheel = await page.evaluate(() => document.body.textContent.includes('Win chance'));
  console.log('wheel:', wheel);
  // pick a target and run an upgrade with balance only ($20)
  await clickBy(/^\+\$10$/);
  await sleep(300);
  await clickBy(/^2x$/);
  await sleep(400);
  await shot('05b-upgrader-set');
  await clickBy(/upgrade · \$/);
  console.log('upgrade spinning...');
  await sleep(5200);
  await shot('05c-upgrader-result');

  // battles
  await clickBy(/case battles/);
  await sleep(1400);
  await shot('06-battles-setup');
  await clickBy(/start battle/);
  console.log('battle running...');
  await sleep(4500);
  await shot('07-battle-result');

  // contracts
  await clickBy(/contracts/);
  await sleep(1300);
  await shot('08-contracts');

  // crash
  await clickBy(/^crash$/);
  await sleep(1300);
  await clickBy(/place bet/);
  await sleep(2300);
  await shot('09-crash-flying');
  try {
    await clickBy(/^cashout /);
    await sleep(900);
    await shot('10-crash-cashout');
  } catch (e) {
    console.log('crash cashout skipped:', e.message.split('\n')[0]);
  }

  // mines
  await clickBy(/^mines$/);
  await sleep(1300);
  await clickBy(/start mining/);
  await sleep(800);
  const tiles = await page.$$('section .grid.grid-cols-5 button');
  if (tiles[1]) await tiles[1].click();
  await sleep(500);
  if (tiles[3]) await tiles[3].click();
  await sleep(800);
  await shot('11-mines');

  // inventory drawer
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await page.click('button[aria-label="Inventory"]');
  await sleep(1000);
  await shot('12-inventory');
  // open trade modal for first skin
  const steamBtn = await page.$('button[aria-label="Inventory"] ~ *');
  const tradeButtons = await page.$$('button');
  const steam = await page.evaluateHandle(() => [...document.querySelectorAll('button')].find((b) => /^steam$/i.test((b.textContent || '').trim())));
  const steamEl = steam.asElement();
  if (steamEl) { await steamEl.click(); await sleep(900); await shot('12b-trade'); await page.keyboard.press('Escape'); await sleep(400); }
  await page.keyboard.press('Escape');
  await sleep(400);

  // fair modal from a bet row
  const fairBtn = await page.$('button[aria-label="Verify fairness"]');
  if (fairBtn) { await fairBtn.click(); await sleep(900); await shot('13-fair'); }

  console.log('\n=== PAGE ERRORS ===');
  console.log(pageErrors.length ? pageErrors.join('\n') : 'none');
  const interesting = consoleErrors.filter((e) => !/Failed to load resource|fonts\.google|fonts\.gstatic|favicon|DevTools|Download the React/i.test(e));
  console.log('\n=== CONSOLE ERRORS (filtered) ===');
  console.log(interesting.length ? interesting.slice(0, 15).join('\n---\n') : 'none');

  if (pageErrors.length) process.exitCode = 1;
} catch (e) {
  console.error('SMOKE FAIL:', e.message);
  await shot('99-failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
