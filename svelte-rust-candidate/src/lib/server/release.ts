import { SITE_URL } from '#lib/site.ts';
import { TEMPLATES } from '#lib/templates.ts';

declare const __PORTAL_CATALOG__: boolean;
export const catalogOnly = __PORTAL_CATALOG__;
const indexPaths = new Set([
	'/', '/brand-kit', '/docs/setup', '/docs/update', '/sitemap.xml',
	...TEMPLATES.map(({slug}) => '/t/' + slug)
]);

export function mayIndex(url: URL, status: number) {
	return catalogOnly && status === 200 && url.origin === SITE_URL && indexPaths.has(url.pathname);
}
