import { catalog } from '#lib/server/catalog.ts';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({params}) => {
	const { selected, source } = await catalog(params.slug);
	if (!selected) error(404, 'Template not found.');
	return { selected, source };
};
