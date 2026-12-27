import { fileURLToPath } from 'node:url';
import { deploymentAdapter } from './adapters.js';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const worker = process.env.DEPLOY_TARGET === 'cloudflare';
export default defineConfig({
	define: { __PORTAL_CATALOG__: JSON.stringify(worker && process.env.PORTAL_PUBLIC_CATALOG === '1') },
	build: { reportCompressedSize: false, sourcemap: false, cssMinify: 'lightningcss' },
	resolve: {
		alias: worker ? {
			'#lib/server/backend/engine.ts': fileURLToPath(new URL('./src/lib/server/backend/wasm-engine.ts', import.meta.url))
		} : {}
	},
	plugins: [tailwindcss(), sveltekit({adapter: deploymentAdapter()})]
});
