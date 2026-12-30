import type { Part } from '../types.js';

/** Joins neighboring strings so each static run costs one `{@html}`. */
export function collapse(parts: Part[]): Part[] {
	if (parts.length === 1 && parts[0] !== '') return parts;
	const result: Part[] = [];
	for (const part of parts) {
		const last = result.length - 1;
		const previous = result[last];
		if (typeof part === 'string' && typeof previous === 'string') result[last] = previous + part;
		else if (part !== '') result.push(part);
	}
	return result;
}

/** The HTML when there is nothing to mount, or `undefined` when there is a component. */
export function singleHtml(parts: Part[]): string | undefined {
	const [only = ''] = parts;
	return parts.length <= 1 && typeof only === 'string' ? only : undefined;
}
