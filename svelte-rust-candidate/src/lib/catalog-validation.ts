import { z } from 'zod';

// Shared by the form and the public projection. Keep in sync with backend/src/api/catalog.rs.
const encoder = new TextEncoder();
const maxBytes = 256 * 1024;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fits(value: string, limit: number) {
	return value.length <= limit && encoder.encode(value).byteLength <= limit;
}

function copy(limit: number) {
	return z.string().refine(
		(value) => value.trim() !== '' && !/[\p{Cc}\p{Cs}]/u.test(value) && fits(value, limit),
		'Enter one line of text up to ' + limit + ' UTF-8 bytes.'
	);
}

// Validate the raw authority before URL normalization could hide explicit ports or credentials.
// Only accept plain HTTPS DNS names and ASCII paths with valid percent escapes.
function publicLink(value: string) {
	if (!fits(value, 2048) || !value.startsWith('https://')) return false;
	const rest = value.slice('https://'.length);
	const slash = rest.indexOf('/');
	const host = slash < 0 ? rest : rest.slice(0, slash);
	const path = slash < 0 ? '' : rest.slice(slash);
	const labels = host.split('.');
	if (host.length > 253 || labels.length < 2 || !/^[a-z]/i.test(labels[labels.length - 1] ?? '')) return false;
	if (!labels.every((part) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return false;
	return /^(?:[a-zA-Z0-9._~!$&'()*+,;=:@/-]|%[0-9a-fA-F]{2})*$/.test(path);
}

const linkMessage = 'Use a plain HTTPS URL without a port, credentials, query or fragment.';
const optionalLink = z.string().refine((s) => s === '' || publicLink(s), linkMessage).default('');

// Convex rows include storage metadata. Project only public fields before sending to Rust.
export const entry = z.object({
	slug: z.string().max(80).regex(slugPattern, 'Use lowercase letters or digits separated by single hyphens.'),
	title: copy(160),
	vertical: copy(160),
	blurb: copy(2048),
	demo: optionalLink,
	repo: optionalLink,
	thumb: z.string(),
	features: z.array(copy(256)).max(64)
}).refine(
	(row) => row.thumb === '/thumbs/' + row.slug + '.webp' || row.thumb === '/thumbs/' + row.slug + '.png',
	{ path: ['thumb'], message: 'Use /thumbs/<slug>.webp or /thumbs/<slug>.png matching this slug.' }
);

export type TemplateValues = z.infer<typeof entry>;

export const templateList = z.array(entry).max(128).superRefine((templates, ctx) => {
	const seen = new Set<string>();
	for (const [index, item] of templates.entries()) {
		if (seen.has(item.slug)) {
			ctx.addIssue({ code: 'custom', path: [index, 'slug'], message: 'Choose a unique template slug.' });
			return;
		}
		seen.add(item.slug);
	}
	// Reserve room for a detail lookup, including a valid but unknown 80-character slug.
	if (!fits(JSON.stringify({ templates, slug: 'a'.repeat(80) }), maxBytes)) {
		ctx.addIssue({ code: 'custom', message: 'Shorten the catalogue to fit the 256 KiB request limit.' });
	}
});

// Existing singleton rows may contain blank form values. Omit those keys entirely so
// they neither override public defaults on read nor erase saved settings on update.
const settingText = z.string().trim().min(1).max(2048);
const settingLink = z.string().trim().refine(publicLink, linkMessage);
export const settingFields = z.preprocess((value) => {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
	return Object.fromEntries(Object.entries(value).filter(([, field]) =>
		typeof field !== 'string' || field.trim() !== ''
	));
}, z.object({
	siteName: settingText, siteDesc: settingText, makerName: settingText,
	makerRole: settingText, makerHandle: settingText,
	makerSite: settingLink, makerGithub: settingLink, makerResources: settingLink
}).partial());
