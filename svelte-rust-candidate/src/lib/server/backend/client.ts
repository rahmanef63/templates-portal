import { error } from '@sveltejs/kit';
import * as env from '$app/env/private';

const loopback = ['localhost', '127.0.0.1', '[::1]'];

export function backendOrigin() {
	if (!env.RUST_API_URL) error(503, 'Set RUST_API_URL to connect the Rust service.');
	try {
		const url = new URL(env.RUST_API_URL);
		if (
			(url.protocol === 'https:' ||
				(url.protocol === 'http:' && loopback.includes(url.hostname))) &&
			!url.username &&
			!url.password &&
			url.pathname === '/' &&
			!url.search &&
			!url.hash
		)
			return url.origin;
	} catch {
		// Report an invalid setting without exposing the URL.
	}
	error(503, 'The Rust API origin is invalid.');
}

export async function fetchRustHealth() {
	const url = backendOrigin() + '/health';
	try {
		return await fetch(url, {
			headers: { accept: 'application/json' },
			redirect: 'error',
			credentials: 'omit',
			signal: AbortSignal.timeout(5000)
		});
	} catch {
		error(502, 'The Rust API could not be reached.');
	}
}

export async function readBoundedJson(response: Response, limit: number): Promise<unknown> {
	const reader = response.body?.getReader();
	if (!reader) error(502, 'Empty backend response.');
	const decoder = new TextDecoder('utf-8', { fatal: true });
	let size = 0;
	let text = '';
	try {
		for (;;) {
			const {done, value} = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > limit) {
				await reader.cancel();
				throw Error('oversize');
			}
			text += decoder.decode(value, { stream: true });
		}
		return JSON.parse(text + decoder.decode());
	} catch {
		error(502, 'Invalid backend response.');
	} finally {
		reader.releaseLock();
	}
}
