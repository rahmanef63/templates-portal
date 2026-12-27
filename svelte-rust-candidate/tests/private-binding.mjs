// Node 24. This test has no Cloudflare credentials, route or deployment step.
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { Miniflare, convertV4MiniflareOptions, Log, LogLevel } from 'miniflare';

const root = resolve(process.env.PORTAL_BUILD || '.cloudflare/output/v1/workers/default');
const sha = b => createHash('sha256').update(b).digest('hex');
const paths = (await readdir(root, { recursive:true, encoding:'utf8' })).sort();
let inventory = '', count = 0;
for (const path of paths) {
  if (!(await stat(join(root,path))).isFile()) continue;
  inventory += sha(await readFile(join(root,path)))+'  '+path.replaceAll('\\','/')+'\n';
  count++;
}
const digest = sha(inventory);
console.error('Build SHA-256',digest,count);
if (process.env.EXPECTED_WORKER_SHA256) assert.equal(digest,process.env.EXPECTED_WORKER_SHA256);
const cfg = JSON.parse(await readFile(join(root,'worker.config.json'),'utf8'));
const checks = [];
const check = (title,ok) => { assert.ok(ok,title); checks.push(title); };
check('only the dedicated stage', cfg.name === 'templates-portal-stage');
check('public URLs disabled', cfg.workersDev === false && cfg.previewUrls === false);
check('no external entrypoints', ['routes','domains','triggers','crons','containers','queues'].every(k=>!cfg[k]));
check('only static assets binding', JSON.stringify(cfg.env) === '{"ASSETS":{"type":"assets"}}');
check('asset-first and CPU ceiling', cfg.assets.runWorkerFirst === false && cfg.limits.cpuMs === 50);
check('no public WASM or source map', !paths.some(p=>p.startsWith('assets/') && /\.(wasm|map)$/.test(p)));
const modulesRoot = join(root,'bundle');
const files = await readdir(modulesRoot,{recursive:true,encoding:'utf8'});
const main = cfg.manifest.mainModule;
const modules = [main,...files.filter(k=>k!==main && /\.(js|wasm)$/.test(k))].map(k=>({
  type:k.endsWith('.wasm')?'CompiledWasm':'ESModule',path:join(modulesRoot,k)
}));
const wasm = modules.filter(m=>m.type==='CompiledWasm');
check('one server WASM engine with no native imports',wasm.length===1 &&
  WebAssembly.Module.imports(new WebAssembly.Module(await readFile(wasm[0].path))).length===0);
const probe = await readFile(new URL('./private-caller/caller.js',import.meta.url),'utf8');
let outbound = 0;
const deny = async()=>{ outbound++; return new Response(null,{status:403}); };
const token = randomBytes(32).toString('hex');
const host = '127.0.0.1';
const worker = {
  name:cfg.name, modulesRoot, modules, outboundService:deny,
  compatibilityDate:cfg.compatibilityDate, compatibilityFlags:cfg.compatibilityFlags,
  assets:{directory:join(root,'assets'),binding:'ASSETS',run_worker_first:false,
    routerConfig:{invoke_user_worker_ahead_of_assets:false,has_user_worker:true},
    assetConfig:{html_handling:cfg.assets.htmlHandling,not_found_handling:cfg.assets.notFoundHandling}}
};
const client = {
  name:'local-caller', script:probe, modules:true, outboundService:deny, bindings:{NONCE:token},
  compatibilityDate:cfg.compatibilityDate, serviceBindings:{STAGE:cfg.name}
};
const edge = new Miniflare(convertV4MiniflareOptions({
  host, port:0, log:new Log(LogLevel.ERROR), workers:[client,worker]
}));
try {
  const base = (await edge.ready).origin;
  check('transient loopback caller',new URL(base).hostname===host);
  const get = async (path,nonce=token,method='GET') => {
    const start = performance.now();
    const res = await edge.dispatchFetch(base+path,{method,redirect:'manual',headers:{'x-probe':nonce}});
    const body = Buffer.from(await res.arrayBuffer());
    return {status:res.status, text:body.toString('utf8'), body, h:res.headers, ms:performance.now()-start};
  };
  check('anonymous denied',(await get('/','')).status===403);
  check('other nonce denied',(await get('/','invalid')).status===403);
  check('POST denied',(await get('/',token,'POST')).status===405);
  check('admin denied',(await get('/admin')).status===404);
  check('query override denied',(await get('/?origin=https://not-allowed.invalid')).status===404);
  check('unlisted service denied',(await get('/api/private')).status===404);
  const {default:caller} = await import('./private-caller/caller.js');
  const local = new Request(base+'/',{headers:{'x-probe':token,cookie:'test=fixture',authorization:'synthetic'}});
  check('service missing fails closed',(await caller.fetch(local,{NONCE:token})).status===503);
  check('nonlocal hostname blocked',(await caller.fetch(new Request('https://untrusted.invalid/',local),{NONCE:token})).status===403);
  const filtered=await caller.fetch(local,{NONCE:token,STAGE:{async fetch(req){
    check('never forward credentials',req.url==='https://catalog.invalid/' && !req.headers.has('cookie') &&
      !req.headers.has('authorization') && !req.headers.has('x-probe') && req.redirect==='manual');
    return new Response('fixture',{headers:{'set-cookie':'test=yes','location':'https://untrusted.invalid/'}});
  }}});
  check('caller strips response cookies and locations',!filtered.headers.has('location') && !filtered.headers.has('set-cookie') &&
    filtered.headers.get('cache-control')==='private, no-store');
  const health = await get('/api/backend/health');
  check('real Rust module invoked',health.status===200 && JSON.parse(health.text).stack==='Rust + WebAssembly');
  const page = await get('/');
  check('seed catalog and unconfigured CMS',page.status===200 && page.text.includes('seed-unconfigured') && page.text.includes('Every template'));
  check('all eight template URLs',new Set([...page.text.matchAll(/href="\/t\/([a-z0-9-]+)"/g)].map(m=>m[1])).size===8);
  check('probe token absent in returned content',!page.text.includes(token));
  const item = await get('/t/agency-studio-os');
  check('dynamic detail SSR',item.status===200 && item.text.includes('agency-studio-os'));
  check('original demo and repo destinations preserved',item.text.includes('https://github.com/rahmanef63/template-agency-studio-os') && item.text.includes('https://agency-studio-os.vercel.app'));
  const image = await get('/thumbs/agency-studio-os.webp');
  check('asset through binding',image.status===200 && image.body.equals(await readFile(join(root,'assets/thumbs/agency-studio-os.webp'))));
  check('stage excludes search robots',/Disallow:\s*\/\s*$/m.test((await get('/robots.txt')).text));
  const durations = [];
  for (let i=0; i<12; i++) {
    const r = await get('/');
    assert.equal(r.status,200);
    durations.push(+r.ms.toFixed(2));
  }
  check('12 sequential warm catalog requests',durations.length===12);
  check('no egress including Convex, Rust HTTP or fallback',outbound===0);
  const sorted = durations.slice().sort((a,b)=>a-b);
  console.log(JSON.stringify({digest,count,checks,outbound,wallMs:{samples:durations,p50:sorted[5],p95:sorted[11]}}));
} finally { await edge.dispose(); }
