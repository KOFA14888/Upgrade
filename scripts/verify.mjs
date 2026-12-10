/* Deterministic state verification: one case open + promo + daily. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer';

const ROOT = path.resolve('dist');
const server = http.createServer(async (req, res) => {
  try {
    const f = path.join(ROOT, req.url === '/' ? '/index.html' : req.url.split('?')[0]);
    res.end(await readFile(f));
  } catch {
    res.end(await readFile(path.join(ROOT, 'index.html')));
  }
});
await new Promise((r) => server.listen(4194, r));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setViewport({ width: 1440, height: 900 });
await page.goto('http://localhost:4194/', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 4200));

const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('upcase_save_v1') || '{}'));

// 1) open Eco
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /eco round/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 800));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^open 1 ·/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 7000));
const resultText = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('div')].filter((d) => /Sell/.test(d.textContent) && /ST™|FN|MW|FT|WW|BS/.test(d.textContent) && d.querySelector('button'));
  return rows.length ? rows[rows.length - 1].textContent.replace(/\s+/g, ' ').slice(0, 160) : 'NO ROW';
});
const saveAfterOpen = await readSave();
console.log('RESULT ROW:', resultText);
console.log('SAVE inventory:', JSON.stringify(saveAfterOpen.inventory?.map((i) => ({ id: i.id, wear: i.wear, st: i.st, value: i.value })), null, 0));
console.log('SAVE balance:', saveAfterOpen.balance, 'nonce:', saveAfterOpen.nonce, 'bets:', saveAfterOpen.myBets?.length);

// close modal
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /keep & close/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 600));

// 2) promo via typing + Redeem
await page.click('button[title="Balance & deposit"]');
await new Promise((r) => setTimeout(r, 700));
const promoInput = await page.$('input[placeholder*="CS2FREE" i]');
if (!promoInput) throw new Error('promo input not found');
await promoInput.type('CS2FREE', { delay: 25 });
await new Promise((r) => setTimeout(r, 200));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Redeem' && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 900));
const saveAfterPromo = await readSave();
const toast = await page.evaluate(() => document.body.textContent.includes('CS2FREE activated'));
const inline = await page.evaluate(() => document.body.textContent.includes('CS2FREE activated: +$50'));
console.log('AFTER PROMO balance:', saveAfterPromo.balance, 'promos:', saveAfterPromo.promos, 'toast:', toast, 'inline:', inline);
await page.screenshot({ path: 'shots/14-promo-applied.png' });

// quick-chip path for a second code
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /WELCOME10/.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 700));
const saveAfterPromo2 = await readSave();
console.log('AFTER WELCOME10 chip balance:', saveAfterPromo2.balance, 'promos:', saveAfterPromo2.promos);
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 400));

// 3) daily free case
const beforeDaily = (await readSave()).inventory.length;
await page.evaluate(() => document.querySelector('button[aria-label="Daily free case"]')?.click());
await new Promise((r) => setTimeout(r, 1200));
const afterDaily = await readSave();
console.log('DAILY inventory delta:', afterDaily.inventory.length - beforeDaily, 'lastDaily set:', !!afterDaily.lastDaily, 'balance unchanged:', afterDaily.balance === saveAfterPromo2.balance);

console.log('PAGE ERRORS:', errors.length ? errors.join('\n') : 'none');
await browser.close();
server.close();
