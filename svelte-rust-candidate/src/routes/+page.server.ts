import { catalog } from '#lib/server/catalog.ts';

export async function load() {
	const { templates, source } = await catalog();
	return { templates, source };
}
