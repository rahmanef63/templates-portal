import { strict as assert } from 'node:assert';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { invoke } from '../src/lib/server/backend/invoke.ts';
import { settingFields, templateList } from '../src/lib/catalog-validation.ts';
import { TEMPLATES } from '../src/lib/templates.ts';

const wasm=await readFile('src/lib/server/backend/catalog.wasm');
const module=new WebAssembly.Module(wasm);
const results=[];
function ok(title,condition) {assert.ok(condition,title);results.push(title)}
ok('WASM needs no system, network or filesystem imports',WebAssembly.Module.imports(module).length===0);
const test=async (label,body,status) => {
	const r=invoke(module,typeof body==='string'?body:JSON.stringify(body));
	ok(label+' status '+status,r.status===status);
	return r.json();
};
const all=await test('Full catalog',{templates:TEMPLATES},200);
assert.deepEqual(all,{templates:TEMPLATES,selected:null});
ok('8 rows in original order',all.templates.length===8);
for (const item of TEMPLATES) {
	const data=await test(item.slug,{templates:TEMPLATES,slug:item.slug},200);
	assert.deepEqual(data.selected,item);
}
const first=TEMPLATES[0];
await test('Missing slug',{templates:TEMPLATES,slug:'not-present'},404);
for (const [title,templates] of [
	['Duplicate',[first,first]],
	['UTF-8 size',[{...first,title:'é'.repeat(81)}]],
	['Wrong thumbnail',[{...first,thumb:'/thumbs/other.png'}]],
	['Link credentials',[{...first,repo:'https://invalid@example.org/path'}]],
	['Query in link',[{...first,demo:'https://example.org/a?x=test'}]],
	['Script scheme',[{...first,demo:'javascript:void(0)'}]],
	['Control character',[{...first,blurb:'line1\nline2'}]],
	['Too many rows',Array(129).fill(first)]
]) {
	ok('Admin rejects '+title,!templateList.safeParse(templates).success);
	const bad=await test(title,{templates},422);
	ok('No user value reflected for '+title,bad.error==='invalid_catalog'&&Object.keys(bad).length===1);
}
await test('Invalid JSON','{',422);
await test('Size boundary +1',' '.repeat(262145),413);
const {repo,demo,...item}=first;
ok('Omitted links default safely',templateList.parse([item])[0].repo==='');
await test('Optional links',{templates:[item]},200);
ok('Existing row edit accepted',templateList.safeParse([{...first,title:'Studio test'},...TEMPLATES.slice(1)]).success);
assert.deepEqual(settingFields.parse({makerName:'   ',siteName:' Studio ',privateField:true}),{siteName:'Studio'});
ok('Omit blank settings and unexpected fields',true);
const last=await test('Fresh instance after rejected input',{templates:[]},200);
assert.deepEqual(last,{templates:[],selected:null});
const dir=process.env.PORTAL_EVIDENCE || 'test-results/portal';
await mkdir(dir,{recursive:true});
const receipt={sha256:createHash('sha256').update(wasm).digest('hex'),bytes:wasm.byteLength,results};
await writeFile(join(dir,'wasm.json'),JSON.stringify(receipt,null,2));
console.log(receipt.sha256,receipt.bytes,results.length,'passed');
