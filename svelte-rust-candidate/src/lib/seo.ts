import { SITE_URL } from './site.ts';

export function absoluteUrl(path: string) {
	return SITE_URL + path;
}

export function jsonLdString(value: object) {
	return JSON.stringify(value).replaceAll('<', '\\u003c');
}

export function breadcrumbList(items: { name: string; path: string }[]) {
	return {
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: absoluteUrl(item.path)
		}))
	};
}

export function schemaGraph(...nodes: object[]) {
	return { '@context': 'https://schema.org', '@graph': nodes };
}
