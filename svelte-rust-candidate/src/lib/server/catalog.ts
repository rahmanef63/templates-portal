import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { readBoundedJson } from './backend/client';
import { runCatalog } from '#lib/server/backend/engine.ts';
import { templateList } from '#lib/catalog-validation.ts';
import { content, entry, slugPattern } from './content';

const catalogResponse = z.object({
	templates: templateList,
	selected: entry.nullable()
});

export async function catalog(slug?: string) {
	if (slug !== undefined && (slug.length > 80 || !slugPattern.test(slug))) error(404, 'Template not found.');

	const { templates, source } = await content();
	const body = JSON.stringify({templates, slug});
	if (new TextEncoder().encode(body).length > 262144) error(502, 'Catalog exceeds the allowed size.');
	const response = await runCatalog(body);
	if (!response.ok) {
		await response.body?.cancel();
		if (response.status === 404 && slug) error(404, 'Template not found.');
		error(502, 'Catalog service rejected the catalog.');
	}
	const result = catalogResponse.safeParse(await readBoundedJson(response, 524288));
	if (!result.success || result.data.selected?.slug !== slug)
		error(502, 'Invalid catalog response.');
	return { ...result.data, source };
}
