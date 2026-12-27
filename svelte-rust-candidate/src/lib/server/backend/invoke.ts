interface CatalogExports {
	memory: WebAssembly.Memory;
	catalog_input_ptr(): number;
	catalog_input_capacity(): number;
	catalog_run(length: number): number;
	catalog_output_ptr(): number;
	catalog_output_len(): number;
}

export function invoke(module: WebAssembly.Module, body: string): Response {
	const engine = new WebAssembly.Instance(module, {}).exports as unknown as CatalogExports;
	const input = new TextEncoder().encode(body);
	const cap = engine.catalog_input_capacity();
	if (cap !== 262144) throw Error('Incompatible catalog module.');
	if (input.byteLength <= cap)
		new Uint8Array(engine.memory.buffer, engine.catalog_input_ptr(), input.byteLength).set(input);
	const status = engine.catalog_run(Math.min(input.byteLength, cap + 1));
	const start = engine.catalog_output_ptr();
	const length = engine.catalog_output_len();
	if (!length || length > 524288) throw Error('Invalid catalog result length.');
	// Memory may have grown during parsing. Copy only the response, never the input window.
	const output = new Uint8Array(engine.memory.buffer, start, length).slice();
	return new Response(output, {status, headers: {'content-type':'application/json', 'cache-control':'no-store'}});
}
