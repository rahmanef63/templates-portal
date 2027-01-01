import { SITE_URL } from '#lib/site.ts';
import { TEMPLATES } from '#lib/templates.ts';

declare const __PORTAL_CATALOG__: boolean;
export const catalogOnly = __PORTAL_CATALOG__;
export const INDEXABLE_PATHS = [
	'/', '/brand-kit', '/docs/setup', '/docs/update',
	...TEMPLATES.map(({slug}) => '/t/' + slug)
];
const indexPaths = new Set([...INDEXABLE_PATHS, '/sitemap.xml']);

export function mayIndex(url: URL, status: number) {
	return catalogOnly && status === 200 && url.origin === SITE_URL && indexPaths.has(url.pathname);
}
