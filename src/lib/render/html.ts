import { fail } from '../errors.js';

export type Attributes = Record<string, string>;

const VOID_ELEMENTS = new Set(
	'area base br col embed hr img input link meta param source track wbr'.split(' ')
);
const TAG_NAME = /^[a-z][\w:.-]*$/i;
const ATTRIBUTE_NAME = /^[^\s"'<>/=\p{Cc}]+$/u;
const SCRIPT_ATTRIBUTE = /^(?:on|srcdoc$)/i;
// Most strings need no escaping, and testing first is several times faster than replacing.
const TEXT_SPECIAL = /[&<>]/;
const ATTRIBUTE_SPECIAL = /[&<>"]/;

export const isVoid = (tag: string): boolean => VOID_ELEMENTS.has(tag.toLowerCase());

export function escapeText(value: string): string {
	if (!TEXT_SPECIAL.test(value)) return value;
	return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function escapeAttribute(value: string): string {
	if (!ATTRIBUTE_SPECIAL.test(value)) return value;
	return escapeText(value).replaceAll('"', '&quot;');
}

/** ProseMirror writes namespaced names as `"http://www.w3.org/2000/svg svg"`. */
export function splitName(name: string): { name: string; xmlns: string | undefined } {
	const space = name.lastIndexOf(' ');
	return space > 0
		? { name: name.slice(space + 1), xmlns: name.slice(0, space) }
		: { name, xmlns: undefined };
}

export function assertTagName(tag: string): void {
	if (!TAG_NAME.test(tag)) {
		fail(`Invalid tag name ${JSON.stringify(tag)} in renderHTML output.`);
	}
}

/** False for names that could break out of the tag, and for attributes that run code. */
const isSafeAttributeName = (name: string): boolean =>
	ATTRIBUTE_NAME.test(name) && !SCRIPT_ATTRIBUTE.test(name);

/**
 * Follows the editor: only null and undefined are left out, and `false` is written as "false".
 * Strings and Svelte elements both use this, so an element renders alike either way.
 */
export function normalizeAttributes(attributes: Record<string, unknown>): Attributes {
	const result: Attributes = {};
	for (const [key, value] of Object.entries(attributes)) {
		if (value === null || value === undefined) continue;
		const { name } = splitName(key);
		if (isSafeAttributeName(name)) result[name] = String(value);
	}
	return result;
}

export function openTag(tag: string, attributes: Attributes): string {
	let html = `<${tag}`;
	for (const [name, value] of Object.entries(attributes)) {
		html += ` ${name}="${escapeAttribute(value)}"`;
	}
	return html + (isVoid(tag) ? '/>' : '>');
}
