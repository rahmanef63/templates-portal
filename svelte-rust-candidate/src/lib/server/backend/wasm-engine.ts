import { error } from '@sveltejs/kit';
import compiled from './catalog.wasm?module';
import { invoke } from './invoke.ts';

// Workerd imports a precompiled module. A fresh instance isolates every call.
export async function runCatalog(body: string): Promise<Response> {
	try {
		return invoke(compiled, body);
	} catch {
		error(503, 'Catalog service unavailable.');
	}
}

export async function health(): Promise<Response> {
	const probe = await runCatalog('{"templates":[]}');
	const result = await probe.text();
	if (!probe.ok || result !== '{"templates":[],"selected":null}') error(503, 'Catalog check failed.');
	return Response.json({ok:true, stack:'Rust + WebAssembly', component:'catalog'});
}
