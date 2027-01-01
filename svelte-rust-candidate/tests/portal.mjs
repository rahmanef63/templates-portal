// Run with Node 24 after building both components. All clients are confined to loopback.
import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './browser.mjs';
import { TEMPLATES } from '../src/lib/templates.ts';
import { stagingRobots } from '../scripts/robots-policy.mjs';

const host = '127.0.0.1';
const directory = resolve(process.env.PORTAL_EVIDENCE || 'test-results/portal');
await mkdir(directory, { recursive: true });
const rustBin = process.env.RUST_BINARY || join(process.env.CARGO_TARGET_DIR || 'backend/target', 'debug/starter-api');
const listen = async server => {
  server.listen(0, host);
  await once(server, 'listening');
  return server.address().port;
};
async function fresh() {
  const server = createServer();
  const port = await listen(server);
  await new Promise(ok => server.close(ok));
  return port;
}
const worker = process.argv.includes('--worker');
const dataOnly = process.argv.includes('--data-only');
const results = [];
const errors = [];
const external = [];
let rust, web, browser, base, edge, deniedOutbound=0;
function check(label, value) {
  assert.ok(value, label);
  results.push(label);
}
const fetchLocal = path => fetch(base + path, {redirect:'error',signal:AbortSignal.timeout(12000)});
async function ready(child, url) {
  for (let i=0; i<180; i++) {
    if (child.exitCode !== null || child.signalCode) throw Error('Local component stopped');
    try {
      const r = await fetch(url, {signal:AbortSignal.timeout(2500)});
      await r.body?.cancel();
      if (r.ok) return;
    } catch {}
    await sleep(120);
  }
  throw Error('Local startup failed');
}
async function close(child) {
  if (!child || child.signalCode || child.exitCode !== null) return;
  const exit = once(child, 'exit');
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 4000);
  await exit;
  clearTimeout(timer);
}
async function start(api, overrides={}) {
  const port = String(await fresh());
  base = 'http://' + host + ':' + port;
  web = spawn(process.execPath, ['build/index.js'], {
    env: { PATH:process.env.PATH, HOST:host, PORT:port, ORIGIN:base, RUST_API_URL:api, ...overrides },
    stdio:['ignore','ignore','inherit']
  });
  await ready(web,base+'/robots.txt');
}
let requests = [], mode = 'synthetic';
const fixture = createServer(async (req,res) => {
  let data='';
  for await(const chunk of req) data+=chunk;
  try {
    const { path } = JSON.parse(data);
    requests.push({path, auth:Boolean(req.headers.authorization || req.headers.cookie)});
    const item = {...TEMPLATES[2],title:'Synthetic row',_id:'test-id',hidden:'never-render-this'};
    const value = path === 'settings:get' ? { siteName:'Studio Fixture', makerSite:'https://example.org', hidden:'never-render-this' }
        : mode==='empty' ? [] : mode==='invalid' ? [{...item,demo:'javascript:void(0)'}] : [item];
    res.writeHead(200, {'content-type':'application/json'});
    res.end(JSON.stringify({status:'success',value,logLines:[]}));
  } catch { res.writeHead(400).end(); }
});
try {
  const address=host+':'+await fresh();
  const api = 'http://'+address;
  if (worker) {
    const { Miniflare, convertV4MiniflareOptions, Log, LogLevel } = await import('miniflare');
    const root=resolve('.cloudflare/output/v1/workers/default');
    const cfg=JSON.parse(await readFile(join(root,'worker.config.json'),'utf8'));
    const modulesRoot=join(root,'bundle');
    const files=await readdir(modulesRoot,{recursive:true,encoding:'utf8'});
    const main=cfg.manifest.mainModule;
    const modules=[main,...files.filter(k=>k!==main && /\.(js|wasm)$/.test(k))].map(k=>({
      type:k.endsWith('.wasm')?'CompiledWasm':'ESModule',path:join(modulesRoot,k)
    }));
    assert.equal(modules.filter(m=>m.type==='CompiledWasm').length,1);
    edge=new Miniflare(convertV4MiniflareOptions({
      modulesRoot, modules, host, port:0, log:new Log(LogLevel.ERROR),
      compatibilityDate:cfg.compatibilityDate,compatibilityFlags:cfg.compatibilityFlags,
      outboundService:async()=>{deniedOutbound++;return new Response(null,{status:403})},
      assets:{ directory:join(root,'assets'),binding:'ASSETS',run_worker_first:cfg.assets.runWorkerFirst,
        routerConfig:{invoke_user_worker_ahead_of_assets:cfg.assets.runWorkerFirst,has_user_worker:true},
        assetConfig:{html_handling:cfg.assets.htmlHandling,not_found_handling:cfg.assets.notFoundHandling} }
    }));
    base=(await edge.ready).origin;
    assert.equal(new URL(base).hostname,host);
  } else {
  rust = spawn(rustBin,[],{env:{ RUST_BIND:address, PATH:process.env.PATH },stdio:['ignore','ignore','inherit']});
  await ready(rust,api+'/health');
  if (!dataOnly) await start(api);
  }
  if(!dataOnly){
  const health=await fetchLocal('/api/backend/health');
  const payload=await health.text();
  if(!health.ok)throw Error('health '+health.status+' '+payload.slice(0,100));
  const healthBody=JSON.parse(payload);
  check('Rust health through SvelteKit',health.ok && healthBody.ok && healthBody.stack===(worker?'Rust + WebAssembly':'Rust + Axum'));
  if(worker){
    check('Core runs in Worker without native origin',healthBody.component==='catalog');
    const css=(await (await fetchLocal('/')).text()).match(/href="([^"]+\.css)"/);
    if (css) {
      const asset=await fetch(new URL(css[1],base+'/'));
      check('Static CSS served first',asset.ok&&!asset.headers.get('x-request-id'));
      check('Fingerprint cache',asset.headers.get('cache-control')?.includes('immutable'));
      await asset.body?.cancel();
    }
  }
  check('Health is not cacheable',health.headers.get('cache-control')?.includes('no-store'));
  const index=await fetchLocal('/');
  const html=await index.text();
  check('SSR catalog from original seed',index.ok && html.includes('seed-unconfigured') && html.includes('Every template'));
  check('Request ID and headers',index.headers.get('x-content-type-options')==='nosniff' && index.headers.get('x-frame-options')==='DENY' && !!index.headers.get('x-request-id'));
  check('Staging noindex, no-store',index.headers.get('x-robots-tag')?.includes('noindex') && index.headers.get('cache-control')?.includes('no-store'));
  check('No admin URL or loopback Rust address in markup',!html.includes(address) && !html.includes('.convex.cloud'));
  for (const row of TEMPLATES) {
    const detail = await fetchLocal('/t/'+row.slug);
    const body=await detail.text();
    check(row.slug+' detail, demo & repo',detail.ok && body.includes('href="'+row.demo+'"') && body.includes('href="'+row.repo+'"') && body.includes('src="'+row.thumb+'"'));
    const thumb=await fetchLocal(row.thumb);
    check(row.slug+' original thumbnail',thumb.ok && Buffer.from(await thumb.arrayBuffer()).equals(await readFile('../public'+row.thumb)));
  }
  for (const path of ['/t/not-in-catalog','/t/INVALID','/no-such-page']) {
    const miss=await fetchLocal(path);
    await miss.body?.cancel();
    check('404 '+path,miss.status===404);
  }
  const site=await (await fetchLocal('/sitemap.xml')).text();
  check('Sitemap lists 12 indexable canonical URLs',site.match(/<loc>/g)?.length===12 && ['/','/brand-kit','/docs/setup','/docs/update'].every(p=>site.includes('<loc>https://free-template.rahmanef.com'+p+'</loc>')) && TEMPLATES.every(t=>site.includes('<loc>https://free-template.rahmanef.com/t/'+t.slug+'</loc>')) && !site.includes('personal-brand-assets') && !site.includes('dashboard') && !site.includes('/api/'));
  const robotsText=await (await fetchLocal('/robots.txt')).text();
  check('Robots preserve AI bots and staging stays noindex',robotsText===stagingRobots() && !robotsText.includes('Disallow: /'));
  const og = Buffer.from(await (await fetchLocal('/opengraph-image.png')).arrayBuffer());
  check('Social image 1200 x 630', og.readUInt32BE(16)===1200 && og.readUInt32BE(20)===630);
  const standalone=await fetchLocal('/personal-brand-assets.html');
  const standaloneBody=Buffer.from(await standalone.arrayBuffer());
  check('Standalone tool byte match',standalone.ok && standaloneBody.equals(await readFile('../public/personal-brand-assets.html')) && standaloneBody.toString('utf8').includes('<meta name="robots" content="noindex, nofollow">'));
  const admin=await fetchLocal('/dashboard/admin');
  check('Admin disabled by default',admin.ok && (await admin.text()).includes('Admin is offline'));
  browser=await launch();
  const context=await browser.newContext({viewport:{width:1440,height:950},serviceWorkers:'block',acceptDownloads:true,reducedMotion:'reduce'});
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin===base || ['data:','blob:'].includes(url.protocol)) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  const tab=await context.newPage();
  tab.setDefaultTimeout(35000);
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('websocket',ws=>external.push(new URL(ws.url()).origin));
  const goto = async path => {
    const r=await tab.goto(base+path,{waitUntil:'load',timeout:40000});
    assert.equal(r.status(),200,path);
    await tab.evaluate(()=>document.fonts.ready);
  };
  const shot = async name => {
    await tab.evaluate(()=>document.fonts.ready);
    await tab.screenshot({timeout:55000,path:join(directory,name+'.jpg'),type:'jpeg',quality:84,animations:'disabled'});
  };
  const fits = async label => {
    await tab.waitForLoadState('load');
    await tab.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const [width,screen]=await tab.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    if(width>screen+1){
      console.log('Layout overflow',await tab.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(e=>[e.tagName,e.className?.toString().slice(0,76),e.getBoundingClientRect().width])));
      await shot('overflow');
    }
    check(label+' fits '+screen+'px ('+width+')',width<=screen+1);
  };
  await goto('/');
  const links = tab.locator('#index a[href^="/t/"]');
  const targets=await links.evaluateAll(items=>items.map(item=>item.getAttribute('href')));
  check('Catalog order and count', targets.length===8 && targets.every((p,i)=>p==='/t/'+TEMPLATES[i].slug));
  check('One visible H1 and skip link',await tab.locator('h1').count()===1 && await tab.locator('a[href="#main"]').count()===1);
  check('Canonical URL',(await tab.locator('link[rel=canonical]').getAttribute('href'))==='https://free-template.rahmanef.com/');
  const homeSchema=JSON.parse(await tab.locator('script[type="application/ld+json"]').textContent());
  check('CollectionPage JSON-LD with eight items',homeSchema['@type']==='CollectionPage' && homeSchema.author?.url==='https://rahmanef.com' && homeSchema.mainEntity?.['@type']==='ItemList' && homeSchema.mainEntity.numberOfItems===8 && homeSchema.mainEntity.itemListElement?.length===8 && homeSchema.mainEntity.itemListElement.every((item,i)=>item.position===i+1 && item.url===((TEMPLATES[i].demo)||'https://free-template.rahmanef.com/t/'+TEMPLATES[i].slug)));
  check('All thumbnails named',await tab.locator('#index img[alt$="preview"]').count()===8);
  check('Three features on first list row', await links.first().locator('li').count()===3);
  await tab.locator('#index img').first().evaluate(img=>img.decode());
  await fits('List');
  await shot('catalog-1440');
  const gallery=tab.getByRole('button',{name:/gallery/i});
  await gallery.press('Enter');
  await tab.locator('#index button[aria-pressed=true]').filter({hasText:/gallery/i}).waitFor();
  check('Keyboard gallery toggle',await links.count()===8 && (await gallery.getAttribute('aria-pressed'))==='true');
  await tab.locator('#index img').first().evaluate(img=>img.decode());
  await shot('gallery-1440');
  await tab.getByRole('button',{name:/switch to light/i}).click();
  await tab.reload();
  check('Theme persisted after reload',await tab.evaluate(()=>document.documentElement.dataset.theme==='light' && localStorage.getItem('theme')==='light'));
  await tab.setViewportSize({width:390,height:844});
  await Promise.all([tab.waitForEvent('load'),tab.locator('header nav button').filter({hasText:/^id$/i}).click()]);
  await tab.locator('html[lang=id]').waitFor();
  check('ID translations and language persistence',(await tab.locator('h1').innerText()).includes('Semua template') && (await context.cookies()).some(c=>c.name==='lang' && c.value==='id'));
  await fits('ID list');
  await shot('catalog-390');
  await tab.getByRole('button',{name:/galeri/i}).click();
  await fits('ID gallery');
  await links.nth(1).click();
  await tab.waitForURL(base+'/t/agency-studio-os');
  check('Agency detail navigation', (await tab.locator('h1').innerText()).trim()===TEMPLATES[1].title);
  await fits('Detail');
  await shot('agency-390');
  await tab.locator('main a[href="/#index"]').first().click();
  await tab.waitForURL(base+'/#index');
  check('Return to index', await links.count()===8);
  await goto('/brand-kit');
  check('Brand Kit unique title and JSON-LD',await tab.title()==='Brand Kit — Portable brand settings & JSON export' && JSON.parse(await tab.locator('script[type="application/ld+json"]').textContent())['@graph'].length===2);
  await fits('Brand Kit');
  const preview=async()=>JSON.parse(await tab.locator('pre code').first().innerText());
  check('Brand Kit default two fields',Object.keys(await preview()).length===2);
  await tab.getByPlaceholder('Acme Studio').fill('  Studio Uji  ');
  await tab.locator('input').last().fill('https://example.org/profile');
  const exported=await preview();
  check('Brand Kit trims and serializes social links',exported.siteName==='Studio Uji' && JSON.parse(exported.socials).instagram==='https://example.org/profile');
  const file=tab.waitForEvent('download');
  await tab.getByRole('button',{name:/Download brand-kit/i}).click();
  const download=await file;
  assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')),exported);
  check('Download matches live JSON',download.suggestedFilename()==='brand-kit.json');
  await tab.setViewportSize({width:1440,height:950});
  await tab.evaluate(()=>window.scrollTo(0,0));
  await shot('brand-kit-1440');
  await tab.setViewportSize({width:390,height:844});
  let code=0;
  for (const route of ['/docs/setup','/docs/update','/dashboard/admin']) {
    await goto(route);
    await fits(route);
    check(route+' main heading',await tab.locator('main h1').count()===1);
    code+=await tab.locator('main pre').count();
  }
  check('Guide code blocks: '+code,code===7);
  check('Offline admin has no form or input',await tab.locator('input,form').count()===0);
  await goto('/personal-brand-assets.html');
  check('Static tool loads',await tab.locator('body').isVisible());
  await context.close();
  await browser.close();
  browser=null;
  check('No browser errors',errors.length===0);
  check('No external requests or WebSockets',external.length===0 && deniedOutbound===0);
  await close(web);
  }
  if(!worker) {
  const mock='http://'+host+':'+await listen(fixture);
  await start(api,{PORTAL_CONVEX_URL:mock});
  const remote=await (await fetchLocal('/')).text();
  check('Synthetic read adapter and settings',remote.includes('Synthetic row') && remote.includes('Studio Fixture') && remote.includes('data-catalog-source="convex"'));
  check('Only projected public fields',!remote.includes('never-render-this'));
  mode='empty';
  check('Empty table uses explicit seed',(await (await fetchLocal('/')).text()).includes('seed-empty'));
  mode='invalid';
  const invalid=await (await fetchLocal('/')).text();
  check('Unsafe row rejected, marked fallback',invalid.includes('seed-unavailable') && !invalid.includes('javascript:void(0)'));
  check('Only anonymous local read-only queries',requests.length>=6 && requests.every(r=>!r.auth && ['templates:list','settings:get'].includes(r.path)));
  await close(rust);
  const offline=await fetchLocal('/');
  check('Rust outage is a real 503',offline.status===503);
  await offline.body?.cancel();
  }
  console.log(JSON.stringify({worker,checks:results.length,errors,external,requests:requests.length}));
} finally {
  if(browser) await browser.close();
  if(edge) await edge.dispose();
  await close(web);
  await close(rust);
  fixture.close();
  if(results.length)console.log('Last check:',results.length,results.at(-1));
  await writeFile(join(directory,worker?'worker-results.json':dataOnly?'adapter-results.json':'results.json'),JSON.stringify({worker,dataOnly,time:new Date().toISOString(),deniedOutbound,results,errors,external,requests},null,2));
}
