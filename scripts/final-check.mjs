/* Trade lifecycle + mobile responsiveness / overflow check. */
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
await new Promise((r) => server.listen(4195, r));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];

// ---------- desktop trade lifecycle ----------
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
page.on('pageerror', (e) => errors.push('desktop: ' + String(e)));
await page.goto('http://localhost:4195/', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 4200));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /eco round/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 800));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^open 1 ·/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 6800));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /keep & close/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 600));
await page.click('button[aria-label="Inventory"]');
await new Promise((r) => setTimeout(r, 900));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^steam$/i.test(b.textContent.trim()) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 900));
await page.screenshot({ path: 'shots/15-trade-form.png' });
const urlInput = await page.$('input[placeholder*="steamcommunity" i]');
await urlInput.type('https://steamcommunity.com/tradeoffer/new/?partner=987654321&token=AbCdEf12', { delay: 12 });
await new Promise((r) => setTimeout(r, 200));
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /send trade offer/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: 'shots/16-trade-code.png' });
const codeVisible = await page.evaluate(() => /TRADE SECURITY CODE|CODE [A-Z0-9]{5}/i.test(document.body.textContent));
console.log('security code shown:', codeVisible);
await new Promise((r) => setTimeout(r, 6500));
await page.screenshot({ path: 'shots/17-trade-done.png' });
const trade = await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('upcase_save_v1') || '{}');
  return { trades: s.trades?.map((t) => ({ status: t.status, code: t.code, hasUrl: /partner=987654321/.test(t.url) })), inv: s.inventory.length };
});
console.log('trade record:', JSON.stringify(trade));
if (!trade.trades?.[0] || trade.trades[0].status !== 'done' || trade.inv !== 0) throw new Error('trade lifecycle failed');

// ---------- mobile responsiveness ----------
const m = await browser.newPage();
await m.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
m.on('pageerror', (e) => errors.push('mobile: ' + String(e)));
await m.goto('http://localhost:4195/', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 4200));
const overflow = [];
async function checkOverflow(view) {
  await new Promise((r) => setTimeout(r, 900));
  const o = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  overflow.push({ view, ...o, bad: o.sw > o.iw + 1 });
  await m.screenshot({ path: `shots/m-${view}.png` });
}
await checkOverflow('home');
// open case modal on mobile
await m.evaluate(() => [...document.querySelectorAll('button')].find((b) => /eco round/i.test(b.textContent) && b.offsetParent)?.click());
await new Promise((r) => setTimeout(r, 900));
await checkOverflow('case-modal');
await m.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 500));
for (const [key, re] of [['upgrader', /^upgrader$/i], ['battles', /case battles/i], ['contracts', /^contracts$/i], ['crash', /^crash$/i], ['mines', /^mines$/i]]) {
  await m.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const b = [...document.querySelectorAll('nav button, header button')].find((x) => rx.test(x.textContent) && x.offsetParent);
    b?.click();
  }, re.source);
  await checkOverflow(key);
}
console.log('overflow report:', JSON.stringify(overflow, null, 0));
const bad = overflow.filter((o) => o.bad);
if (bad.length) console.log('OVERFLOW VIEWS:', bad.map((b) => `${b.view}(${b.sw}/${b.iw})`).join(', '));
console.log('PAGE ERRORS:', errors.length ? errors.join('\n') : 'none');
await browser.close();
server.close();
if (errors.length) process.exitCode = 1;
