import { adminOrigin } from '#lib/server/content.ts';

export function load() {
	return { adminUrl: adminOrigin() };
}
