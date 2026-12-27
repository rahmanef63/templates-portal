import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'templates-portal-stage',
		compatibilityDate: '2026-12-01',
		compatibilityFlags: ['nodejs_compat'],
		workersDev: false,
		previewUrls: false,
		assets: { runWorkerFirst: false, htmlHandling: 'none', notFoundHandling: 'none' },
		limits: { cpuMs: 50 },
		observability: { enabled: false }
	}
});
