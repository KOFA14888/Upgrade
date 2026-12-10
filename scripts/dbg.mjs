import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import puppeteer from 'puppeteer';
const ROOT = path.resolve('dist');
const server = http.createServer(async (req,res)=>{ try{ const f=path.join(ROOT, req.url==='/'?'/index.html':req.url.split('?')[0]); const d=await readFile(f); res.end(d);}catch{ const i=await readFile(path.join(ROOT,'index.html')); res.end(i);} });
await new Promise(r=>server.listen(4191,r));
const browser = await puppeteer.launch({headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
const errs=[];
page.on('pageerror',e=>errs.push(String(e)));
page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,200)); });
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:4191/',{waitUntil:'load'});
for (const w of [1000,2000,4000,6000]){
  await new Promise(r=>setTimeout(r,w));
  const r = await page.evaluate(()=>{
    const btns=[...document.querySelectorAll('button')];
    const find = btns.find(b=>b.innerText.replace(/\s+/g,' ').includes('Eco Round'));
    return { t: document.body.innerText.length, nbtns: btns.length, found: !!find, foundTxt: find?find.innerText.replace(/\s+/g,' ').slice(0,90):null, grid: !!document.querySelector('#case-grid') };
  });
  console.log('after +',w, JSON.stringify(r));
}
console.log('ERRORS:', errs.slice(0,8));
await browser.close(); server.close();
