import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import * as env from '$app/env/private';
import { entry, slugPattern, templateList, settingFields } from '#lib/catalog-validation.ts';
export { entry, slugPattern };
import { MAKER, SITE_NAME, SITE_DESC } from '#lib/site.ts';
import { catalogOnly } from './release';
import { TEMPLATES } from '#lib/templates.ts';

const defaults = {
	siteName: SITE_NAME, siteDesc: SITE_DESC,
	makerName: MAKER.name, makerRole: MAKER.role, makerHandle: MAKER.handle,
	makerSite: MAKER.site, makerGithub: MAKER.github, makerResources: MAKER.resources
};

export function convexOrigin() {
	if (catalogOnly || !env.PORTAL_CONVEX_URL) return null;
	const url = new URL(env.PORTAL_CONVEX_URL);
	const cloud = url.protocol === 'https:' && !url.port && /^[a-z0-9-]+\.convex\.cloud$/.test(url.hostname);
	const local = url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port;
	if ((!cloud && !local) || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
		throw Error('Invalid portal deployment origin.');
	return url.origin;
}

export function adminOrigin() {
	return env.PORTAL_ADMIN_ENABLED === 'true' ? convexOrigin() : null;
}

// Unauthenticated reads only. Do not forward cookies or follow upstream redirects.
async function read(name: 'settings:get' | 'templates:list') {
	const url = convexOrigin();
	if (!url) return null;
	const c = new ConvexHttpClient(url, {
		logger: false,
		fetch: (input, init) => fetch(input, {
			...init, credentials: 'omit', redirect: 'error',
			cache: 'no-store', signal: AbortSignal.timeout(3500)
		})
	});
	const value: unknown = await c.query(makeFunctionReference<'query'>(name), {});
	return value;
}

export async function settings() {
	try {
		const row = await read('settings:get');
		if (row) return { settings: {...defaults, ...settingFields.parse(row)}, settingsSource: 'convex' };
		return { settings: defaults, settingsSource: !catalogOnly && env.PORTAL_CONVEX_URL ? 'seed-empty' : 'seed-unconfigured' };
	} catch {
		return { settings: defaults, settingsSource: 'seed-unavailable' };
	}
}

export async function content() {
	try {
		const rows = await read('templates:list');
		if (rows) {
			const templates = templateList.parse(rows);
			if (templates.length) return { templates, source: 'convex' };
		}
		return { templates: TEMPLATES, source: !catalogOnly && env.PORTAL_CONVEX_URL ? 'seed-empty' : 'seed-unconfigured' };
	} catch {
		return { templates: TEMPLATES, source: 'seed-unavailable' };
	}
}
