import { catalogOnly, mayIndex } from '#lib/server/release.ts';
import { settings } from '#lib/server/content.ts';
import { SITE_URL } from '#lib/site.ts';
import type { Lang } from '#lib/dictionaries.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({cookies, url}) => {
	const lang: Lang = cookies.get('lang') === 'id' ? 'id' : 'en';
	return { lang, catalogOnly, indexable: mayIndex(url, 200), canonical: SITE_URL, ...await settings() };
};
