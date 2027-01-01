import { SITE_URL } from '#lib/site.ts';
import { INDEXABLE_PATHS } from '#lib/server/release.ts';

export function GET() {
	const urls = INDEXABLE_PATHS.map((path) => '<url><loc>' + SITE_URL + path + '</loc></url>').join('');
	return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>', {
		headers: {'content-type': 'application/xml; charset=utf-8'}
	});
}
