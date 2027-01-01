// Test the separately built public catalog. The canonical hostname is simulated only in workerd.
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { readFile, readdir, mkdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Miniflare, convertV4MiniflareOptions, Log, LogLevel } from 'miniflare';
import { TEMPLATES } from '../src/lib/templates.ts';
import { launch } from './browser.mjs';
import { publicRobots } from '../scripts/robots-policy.mjs';
const publicBase='https://free-template.rahmanef.com';
const out=resolve(process.env.CATALOG_EVIDENCE || 'test-results/public');
await mkdir(out,{recursive:true});
const root=resolve('.cloudflare/output/v1/workers/default');
const cfg=JSON.parse(await readFile(join(root,'worker.config.json'),'utf8'));
const modulesRoot=join(root,'bundle');
const files=await readdir(modulesRoot,{recursive:true,encoding:'utf8'});
const main=cfg.manifest.mainModule;
const modules=[main,...files.filter(k=>k!==main && /\.(js|wasm)$/.test(k))].map(k=>({
  type:k.endsWith('.wasm')?'CompiledWasm':'ESModule',path:join(modulesRoot,k)
}));
const sha=b=>createHash('sha256').update(b).digest('hex');
const checks=[],fails=[],metrics=[],shots=[],egress=[];
function check(label,ok){(ok?checks:fails).push(label);if(!ok) console.error('FAIL',label);}
let inventory='',moduleBytes=0;
for (const key of (await readdir(root,{recursive:true})).sort()) {
  if (!(await stat(join(root,key))).isFile())continue;
  const data=await readFile(join(root,key));
  inventory+=sha(data)+'  '+key.replaceAll('\\','/')+'\n';
  if(key.startsWith('bundle/'))moduleBytes+=data.length;
}
await writeFile(join(out,'manifest.sha256'),inventory);
const digest=sha(inventory);
const wasm=modules.filter(m=>m.type==='CompiledWasm');
assert.equal(wasm.length,1);
const rust=sha(await readFile(wasm[0].path));
check('Same reviewed Rust catalog',rust==='d53a8fd6960f6b6a6ab0ff20998d5be7660dd558814f4eba1a20bede37cb2e19');
check('No static server module',!inventory.match(/  assets\/.*\.(wasm|map|env)$/m));
check('No automatic ingress or paid bindings',cfg.name==='free-template-catalog' && !cfg.workersDev && !cfg.previewUrls &&
  !cfg.routes && !cfg.domains && !cfg.triggers && !cfg.assets.runWorkerFirst && !cfg.observability.enabled &&
  cfg.limits.cpuMs===50 && JSON.stringify(cfg.env)==='{"ASSETS":{"type":"assets"}}');
const mf=new Miniflare(convertV4MiniflareOptions({
 modulesRoot,modules,host:'127.0.0.1',port:0,log:new Log(LogLevel.ERROR),
 compatibilityDate:cfg.compatibilityDate, compatibilityFlags:cfg.compatibilityFlags,
 outboundService:async()=>{egress.push('external');return new Response(null,{status:403});},
 // Deliberately poison the optional adapter. A read-only catalog must not contact it.
 bindings:{PORTAL_CONVEX_URL:'https://synthetic.invalid.convex.cloud',PORTAL_ADMIN_ENABLED:'true'},
 assets:{directory:join(root,'assets'),binding:'ASSETS',run_worker_first:false,
   routerConfig:{invoke_user_worker_ahead_of_assets:false,has_user_worker:true},
   assetConfig:{html_handling:'none',not_found_handling:'none'}}
}));
let browser;
try{
 const base=(await mf.ready).origin;
 const req=async (path,host=publicBase,headers={})=>{
   const r=await mf.dispatchFetch(host+path,{redirect:'manual',headers});
   const b=Buffer.from(await r.arrayBuffer());
   return {status:r.status,h:r.headers,b,text:b.toString('utf8')};
 };
 for (const path of ['/','/docs/setup','/docs/update','/brand-kit',...TEMPLATES.map(t=>'/t/'+t.slug)]) {
   const r=await req(path);
   check('public SEO '+path,r.status===200 && r.h.get('x-robots-tag')==='index, follow' &&
     r.text.includes('content="index, follow"')&&r.text.includes('rel="canonical" href="'+publicBase+path+'"'));
   check('security '+path,r.h.get('cache-control')==='private, no-store'&&!r.h.has('set-cookie')&&
     r.h.get('x-frame-options')==='DENY'&&r.h.get('x-content-type-options')==='nosniff');
   check('social metadata '+path,r.text.includes('summary_large_image')&&r.text.includes('property="og:type" content="website"'));
   check('no live demo or CMS connection '+path,!/href="https:\/\/[^"]+\.vercel\.app/.test(r.text) && !r.text.includes('synthetic.invalid'));
   const ld=r.text.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
   if(path==='/')check('seed catalog from Rust',r.text.includes('seed-unconfigured')&&r.text.includes('Every template'));
   if(path==='/brand-kit')check('Brand Kit JSON-LD',!!ld && ld[1].includes('"BreadcrumbList"') && ld[1].includes('"WebApplication"') && JSON.parse(ld[1])['@graph'].length===2);
   if(path.startsWith('/docs/'))check('docs JSON-LD '+path,!!ld && JSON.parse(ld[1])['@type']==='BreadcrumbList');
   if(path.startsWith('/t/')){
     const t=TEMPLATES.find(t=>path==='/t/'+t.slug);
     check('verified source and image '+path,r.text.includes('href="'+t.repo+'"')&&r.text.includes('Demo under review')&&
       (await req(t.thumb)).b.equals(await readFile('../public'+t.thumb)));
     check('detail JSON-LD '+path,!!ld && ld[1].includes('"BreadcrumbList"') && ld[1].includes('"SoftwareApplication"') && JSON.parse(ld[1])['@graph'].length===2);
   }
 }
 check('noncanonical host blocked from indexing',(await req('/','https://preview.invalid')).h.get('x-robots-tag')?.includes('noindex'));
 const robots=await req('/robots.txt');
 check('public robots with AI bots and private exclusions',robots.text===publicRobots() && !robots.h.get('x-request-id') &&
   ['GPTBot','ClaudeBot','PerplexityBot','Google-Extended'].every(bot=>robots.text.includes('User-agent: '+bot+'\nAllow: /\nDisallow: /dashboard/\nDisallow: /api/\n')) &&
   robots.text.includes('User-agent: *\nAllow: /\nDisallow: /dashboard/\nDisallow: /api/\n'));
 const sitemap=(await req('/sitemap.xml')).text;
 check('sitemap of 12 indexable canonical paths',sitemap.match(/<loc>/g)?.length===12 && sitemap.includes('<loc>'+publicBase+'/</loc>') &&
   sitemap.includes('<loc>'+publicBase+'/brand-kit</loc>') && sitemap.includes('<loc>'+publicBase+'/docs/setup</loc>') &&
   sitemap.includes('<loc>'+publicBase+'/docs/update</loc>') && TEMPLATES.every(t=>sitemap.includes('<loc>'+publicBase+'/t/'+t.slug+'</loc>')) &&
   !sitemap.includes('personal-brand-assets') && !sitemap.includes('dashboard') && !sitemap.includes('/api/'));
 for (const path of ['/t/missing','/no-such-route','/api/backend/health','/dashboard/admin']) {
   const r=await req(path);
   check('non-indexable '+path,r.h.get('x-robots-tag')==='noindex, nofollow');
   if(path.startsWith('/api/'))check('Rust health',r.status===200 && JSON.parse(r.text).stack==='Rust + WebAssembly');
   else if(path.includes('admin'))check('admin offline even with binding sentinel',r.text.includes('Admin is offline')&&!r.text.includes('synthetic.invalid'));
   else check('true 404 '+path,r.status===404);
 }
 const tools=await req('/personal-brand-assets.html');
 check('offline image tool',tools.status===200 && tools.h.get('content-security-policy')?.includes("connect-src 'none'") &&
   tools.h.get('x-robots-tag')==='noindex, nofollow' && tools.text.includes('<meta name="robots" content="noindex, nofollow">'));
 const mobile=await req('/t/agency-studio-os',publicBase,{cookie:'lang=id'});
 check('Indonesian availability label',mobile.text.includes('Demo sedang diverifikasi'));
 check('no backend requests',!egress.length);
 for (let i=0;i<8;i++){const start=performance.now();assert.equal((await req('/')).status,200);metrics.push(+(performance.now()-start).toFixed(2))}
 if (!process.argv.includes('--http-only')) {
   browser=await launch();
   for (const [width,height] of [[887,961],[390,844],[1366,900]]) {
     const ctx=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",serviceWorkers:'block'});
     await ctx.route('**/*',route=>{
       if(new URL(route.request().url()).origin===base)return route.continue();
       egress.push('browser');return route.abort();
     });
     const page=await ctx.newPage();
     page.setDefaultTimeout(18000);
     page.on('pageerror',()=>fails.push('browser exception'));
     const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
     const shot=async label=>{const name=label+'-'+width+'.jpg';await page.screenshot({path:join(out,name),type:'jpeg',quality:76,animations:'disabled'});shots.push(name)};
     await page.goto(base+'/',{waitUntil:'networkidle'});
     const schema=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
     check('CollectionPage JSON-LD with 8 internal URLs '+width,schema['@type']==='CollectionPage'&&schema.author?.url==='https://rahmanef.com'&&schema.mainEntity?.['@type']==='ItemList'&&schema.mainEntity.numberOfItems===8&&schema.mainEntity.itemListElement?.length===8&&schema.mainEntity.itemListElement.every(t=>t.url.startsWith(publicBase+'/t/')));
     await page.locator('#index img').first().evaluate(i=>i.decode());
     check('list fit '+width,await fit());await shot('catalog');
     const masthead=page.locator('.portal-stack');
     const mode=page.locator('header button[aria-label*="theme"]');
     const isStack=()=>masthead.evaluate(el=>el.textContent==='Svelte · Rust · Convex' && el.offsetWidth>0);
     const palette=()=>page.evaluate(()=>{
       const toRGB=color=>color.match(/[0-9.]+/g).slice(0,3).map(Number);
       const luminosity=rgb=>rgb.map(v=>v/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4)
         .reduce((total,x,i)=>total+x*[.2126,.7152,.0722][i],0);
       const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
       const bg=luminosity(toRGB(getComputedStyle(document.body).backgroundColor));
       const warm=[...document.querySelectorAll('.portal-stack span')].map(el=>toRGB(getComputedStyle(el).color));
       const active=getComputedStyle(document.querySelector('#index [aria-pressed=true]'));
       const button=ratio(luminosity(toRGB(active.color)),luminosity(toRGB(active.backgroundColor)));
       const nav=document.querySelector('header nav');
       return {theme:document.documentElement.dataset.theme,warm,
        contrast:[...warm.map(rgb=>ratio(luminosity(rgb),bg)),button],
        fits:nav.scrollWidth<=nav.clientWidth+1 && document.querySelector('.portal-stack').getBoundingClientRect().right<=innerWidth};
     });
     const testPalette=async name=>{
       const {theme,warm,contrast,fits}=await palette();
       check(name+' warm stack '+width,theme===name && warm.length===3 && new Set(warm.map(c=>c.join(','))).size===3 &&
         warm.every(([r,g,b])=>r>b && r>g) && warm[2][1]>warm[0][1] && warm[0][1]>warm[1][1]);
       check(name+' label and control contrast '+width,contrast.every(r=>r>=4.5));
       check(name+' masthead in bounds '+width,fits && await isStack());
     };
     await page.evaluate(()=>document.fonts.ready);
     await testPalette('dark');
     await mode.click();
     await page.locator('html[data-theme=light]').waitFor();
     await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.constructor.name==='CSSTransition').map(a=>a.finished.catch(()=>{}))));
     await testPalette('light');
     await shot('light');
     await page.reload({waitUntil:'networkidle'});
     check('theme persisted '+width,await page.evaluate(()=>document.documentElement.dataset.theme==='light' && localStorage.getItem('theme')==='light'));
     await page.locator('header button').filter({hasText:/^id$/i}).click();
     await page.getByRole('button',{name:/^galeri$/i}).waitFor();
     await page.waitForLoadState('networkidle');
     check('Indonesian stack and theme '+width,await isStack() && await page.locator('html').getAttribute('data-theme')==='light');
     await mode.click();
     await page.locator('html[data-theme=dark]').waitFor();
     await page.locator('header button').filter({hasText:/^en$/i}).click();
     await page.getByRole('button',{name:/^gallery$/i}).waitFor();
     await page.waitForLoadState('networkidle');
     check('English stack and theme '+width,await isStack() && await page.locator('html').getAttribute('data-theme')==='dark');
     const gallery=page.getByRole('button',{name:/gallery/i});
     await gallery.press('Enter');await page.locator('#index button[aria-pressed=true]').filter({hasText:/gallery/i}).waitFor();
     check('keyboard gallery '+width,await fit());await shot('gallery');
     await page.locator('a[href="/t/agency-studio-os"]').first().click();
     await page.waitForURL(base+'/t/agency-studio-os');
     check('no broken call to action '+width,await page.locator('a[href*="vercel.app"]').count()===0 && await fit());
     await page.getByText('Demo under review',{exact:true}).waitFor(); await shot('detail');
     await ctx.close();
   }
   check('no third-party requests',!egress.length);
 }
} finally {
 await browser?.close();await mf.dispose();
 const row={digest,rust,moduleBytes,checks,fails,metrics,egress,shots};
 await writeFile(join(out,'result.json'),JSON.stringify(row));
 console.log(JSON.stringify({...row,checks:checks.length}));
}
assert.equal(fails.length,0);
