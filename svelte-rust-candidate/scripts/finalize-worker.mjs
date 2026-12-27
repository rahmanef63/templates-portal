import {readFileSync, writeFileSync, readdirSync, unlinkSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='.cloudflare/output/v1/workers/default';
const assets=join(root,'assets');
const config=JSON.parse(readFileSync(join(root,'worker.config.json'),'utf8'));
assert.equal(config.workersDev,false);
assert.equal(config.previewUrls,false);
assert.equal(config.assets.runWorkerFirst,false);
assert.equal(config.limits.cpuMs,50);
assert.equal(config.assets.htmlHandling,'none');
assert.equal(config.observability.enabled,false);
assert.deepEqual(config.env,{ASSETS:{type:'assets'}});
for (const key of ['routes','domains','triggers','containers','crons']) assert.ok(!config[key]?.length);
const modules=Object.entries(config.manifest.modules).filter(([,entry])=>entry.type==='wasm');
assert.equal(modules.length,1);
const [path]=modules[0];
assert.match(path,/^server\/_app\/immutable\/assets\/catalog\.[A-Za-z0-9_-]+\.wasm$/);
const wasm=readFileSync(join(root,'bundle',path));
assert.ok(wasm.equals(readFileSync('src/lib/server/backend/catalog.wasm')));
// The adapter copies immutable assets to both destinations. Only remove the identical
// generated server module from the public directory, never from the Worker bundle.
const all=readdirSync(assets,{recursive:true,encoding:'utf8'});
const duplicate=path.slice('server/'.length);
if (all.includes(duplicate)) {
	assert.ok(readFileSync(join(assets,duplicate)).equals(wasm));
	unlinkSync(join(assets,duplicate));
}
const headerPath=join(assets,'_headers');
const headers=readFileSync(headerPath,'utf8');
if (headers.includes('Cache-Control: public, immutable, max-age=31536000'))
	writeFileSync(headerPath,headers.replace('  Cache-Control: public, max-age=31536000, immutable\n',''));
const published=readdirSync(assets,{recursive:true,encoding:'utf8'});
assert.ok(!published.some(k=>/\.wasm(\.js)?$|\.map$|(^|\/)\.env|\.key$/.test(k)));
console.log('Local Worker output checked',JSON.stringify({name:config.name,module:path,sha256:createHash('sha256').update(wasm).digest('hex'),cpuMs:config.limits.cpuMs,bindings:Object.keys(config.env),publicWasm:false,workersDev:config.workersDev,previewUrls:config.previewUrls}));
