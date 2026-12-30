import {
	type AnyExtension,
	type ExtensionAttribute,
	getExtensionField,
	getRenderedAttributes,
	type MarkConfig,
	type Mark as MarkExtension,
	type NodeConfig,
	type Node as NodeExtension
} from '@tiptap/core';
import type { Mark, Node } from '@tiptap/pm/model';
import { fail } from '../errors.js';
import type { Part } from '../types.js';
import { escapeText } from './html.js';
import { parseSpec, renderSpec, withHole } from './spec.js';

type Render<T> = (target: T, children: Part[]) => Part;
type Attrs = Node['attrs'];

function extensionContext(extension: AnyExtension) {
	return { name: extension.name, options: extension.options, storage: extension.storage };
}

/** True if any element in the output has an empty `href`, however deep an extension nests its link. */
function hasBlockedHref(spec: unknown): boolean {
	const { attributes, children } = parseSpec(spec);
	return (
		('href' in attributes && !attributes.href) ||
		children.some((child) => Array.isArray(child) && hasBlockedHref(child))
	);
}

/**
 * Tiptap's Link blocks unsafe URLs inside `renderHTML`, by returning an empty `href`. A component
 * replaces that output, so this passes the result of the check on to it.
 */
function withCheckedHref(attrs: Attrs, renderHTML: () => unknown): Attrs {
	if (!attrs.href) return attrs;
	return hasBlockedHref(renderHTML()) ? { ...attrs, href: '' } : attrs;
}

export function createNodeRenderer(
	extension: NodeExtension,
	attributes: ExtensionAttribute[]
): Render<Node> {
	const { name } = extension;
	const { staticComponent: component } = extension.config;
	const renderHTML = getExtensionField<NodeConfig['renderHTML']>(
		extension,
		'renderHTML',
		extensionContext(extension)
	);
	const render = (node: Node) =>
		renderHTML?.({ node, HTMLAttributes: getRenderedAttributes(node, attributes) });

	if (component) {
		return (node, children) => ({
			kind: 'node',
			component,
			props: {
				node,
				attrs: renderHTML ? withCheckedHref(node.attrs, () => render(node)) : node.attrs
			},
			children
		});
	}
	if (name === 'text') return (node) => escapeText(node.text ?? '');

	return (node, children) => {
		if (!renderHTML)
			fail(`Node "${name}" has no renderHTML. Add one, or give the extension a "staticComponent".`);
		return renderSpec(render(node), children);
	};
}

export function createMarkRenderer(
	extension: MarkExtension,
	attributes: ExtensionAttribute[]
): Render<Mark> {
	const { name } = extension;
	const { staticComponent: component } = extension.config;
	const renderHTML = getExtensionField<MarkConfig['renderHTML']>(
		extension,
		'renderHTML',
		extensionContext(extension)
	);
	const render = (mark: Mark) =>
		renderHTML?.({ mark, HTMLAttributes: getRenderedAttributes(mark, attributes) });

	if (component) {
		return (mark, children) => ({
			kind: 'mark',
			component,
			props: {
				mark,
				attrs: renderHTML ? withCheckedHref(mark.attrs, () => render(mark)) : mark.attrs
			},
			children
		});
	}

	return (mark, children) => {
		if (!renderHTML)
			fail(`Mark "${name}" has no renderHTML. Add one, or give the extension a "staticComponent".`);
		return renderSpec(withHole(render(mark)), children);
	};
}
