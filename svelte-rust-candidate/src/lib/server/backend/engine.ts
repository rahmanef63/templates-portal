import { error } from '@sveltejs/kit';
import { backendOrigin, fetchRustHealth, readBoundedJson } from './client';
import { backendHealth } from '#lib/backend.ts';

export async function runCatalog(body: string) {
	const origin = backendOrigin();
	return fetch(origin + '/catalog', {
		method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
		body, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000)
	}).catch(() => error(503, 'Catalog service unavailable.'));
}

export async function health(): Promise<Response> {
	const response = await fetchRustHealth();
	if (!response.ok) {
		await response.body?.cancel();
		error(502, 'The Rust API is not healthy.');
	}
	const result = backendHealth.safeParse(await readBoundedJson(response, 4096));
	if (!result.success) error(502, 'Invalid health response.');
	return Response.json(result.data);
}
