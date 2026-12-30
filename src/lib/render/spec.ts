import { fail } from '../errors.js';
import type { Part } from '../types.js';
import {
	type Attributes,
	assertTagName,
	escapeText,
	isVoid,
	normalizeAttributes,
	openTag,
	splitName
} from './html.js';
import { collapse, singleHtml } from './parts.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function element(
	tag: string,
	attributes: Attributes,
	xmlns: string | undefined,
	children: Part[],
	keepElement: boolean
): Part {
	if (isVoid(tag)) return openTag(tag, attributes);
	const content = collapse(children);
	const html = singleHtml(content);
	if (html !== undefined && !keepElement) return `${openTag(tag, attributes)}${html}</${tag}>`;
	return {
		kind: 'element',
		props: { tag, attributes, xmlns },
		children: content
	};
}

interface ParsedSpec {
	name: string;
	attributes: Record<string, unknown>;
	children: unknown[];
}

function isAttributes(value: unknown): value is Record<string, unknown> {
	return (
		typeof value === 'object' && value !== null && !Array.isArray(value) && !('nodeType' in value)
	);
}

/** ProseMirror types a spec's contents as `any`, so this is the one place that checks its shape. */
export function parseSpec(spec: unknown): ParsedSpec {
	if (!Array.isArray(spec) || typeof spec[0] !== 'string') {
		fail(
			'renderHTML must return a string or an array. DOM nodes need a browser and are not supported.'
		);
	}
	const name = spec[0];
	const second: unknown = spec[1];
	if (isAttributes(second)) return { name, attributes: second, children: spec.slice(2) };
	const childrenStart = second === null || second === undefined ? 2 : 1;
	return { name, attributes: {}, children: spec.slice(childrenStart) };
}

const hasHole = (spec: unknown): boolean =>
	spec === 0 || (Array.isArray(spec) && spec.some(hasHole));

/** Like ProseMirror, a mark without a content hole wraps its text in the outer element. */
export const withHole = (spec: unknown): unknown =>
	Array.isArray(spec) && !hasHole(spec) ? [...spec, 0] : spec;

/**
 * `{@html}` parses its string as HTML, so a shape next to a component inside an `<svg>` would not
 * draw. `keepElement` keeps those as elements.
 */
export function renderSpec(
	spec: unknown,
	content: Part[],
	parentNamespace?: string,
	keepElement = false
): Part {
	if (typeof spec === 'string') return escapeText(spec);
	const { name, attributes, children } = parseSpec(spec);
	const { name: tag, xmlns = tag === 'svg' ? SVG_NAMESPACE : parentNamespace } = splitName(name);
	assertTagName(tag);
	const childNamespace = tag === 'foreignObject' ? undefined : xmlns;
	const keepChildren =
		childNamespace === SVG_NAMESPACE &&
		(keepElement || (hasHole(spec) && singleHtml(content) === undefined));
	const parts: Part[] = [];
	for (const child of children) {
		if (child === 0) parts.push(...content);
		else parts.push(renderSpec(child, content, childNamespace, keepChildren));
	}
	return element(tag, normalizeAttributes(attributes), xmlns, parts, keepElement);
}
