// A local social image for the catalog snapshot. No remote services.
import { launch } from './browser.mjs';
import { TEMPLATES } from '../src/lib/templates.ts';
const browser = await launch();
try {
  const tab = await browser.newPage({viewport: {width:1200, height:630}});
  await tab.route('**/*', route => route.abort());
  await tab.setContent(`<!DOCTYPE html><html lang="en"><style>
  *{box-sizing:border-box}body{margin:0;background:#110e0c;color:#fff5e6;font:16px Georgia,serif}
  header,.intro,.num{display:flex;align-items:center;justify-content:space-between}
  header,small,em,.num{font:15px monospace;letter-spacing:2px;color:#bcafa4}
  header{padding:22px 56px;border-bottom:2px solid #675144}
  .intro{padding:27px 56px;align-items:flex-end} .intro div{font-size:40px;letter-spacing:-1px}
  em,.num{color:#ff974a}em{display:block;margin-bottom:8px;letter-spacing:4px}
  main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:0 56px}
  article{height:118px;background:#211a16;border:1px solid #3a2e27;border-left:4px solid #ff7264;padding:16px 18px;font-size:25px}
  article small{display:block;font-size:13px;letter-spacing:1.5px;margin-top:6px;text-transform:uppercase}
  .num{margin:0 0 14px}.num:after{content:'';border-radius:50%;height:8px;width:8px;background:#ffd05b}
  </style><header>FREE TEMPLATES — ISSUE Nº 01<span>FREE-TEMPLATE.RAHMANEF.COM</span></header>
  <div class="intro"><div><em>THE CURATED INDEX</em>Every template, clone &amp; ship.</div>
  <small>08 · SVELTE · RUST · CONVEX</small></div><main></main></html>`);
  await tab.evaluate(rows => {
    for(const [i,row] of rows.slice(0,9).entries()){
      const item = document.createElement('article');
      const number = document.createElement('div');
      number.className='num';
      number.textContent=String(i+1).padStart(2,'0');
      const label=document.createElement('small');
      label.textContent=row.vertical;
      item.append(number,row.title,label);
      document.querySelector('main').append(item);
    }
  }, TEMPLATES);
  await tab.screenshot({path:'static/opengraph-image.png',type:'png'});
} finally { await browser.close(); }
