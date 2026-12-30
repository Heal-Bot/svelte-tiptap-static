import {
	getAttributesFromExtensions,
	getSchemaByResolvedExtensions,
	resolveExtensions,
	splitExtensions
} from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { fail } from './errors.js';
import { parseDocument } from './render/document.js';
import { createMarkRenderer, createNodeRenderer } from './render/extensions.js';
import { collapse } from './render/parts.js';
import type { Part, StaticRenderer, StaticRendererOptions } from './types.js';

export function createStaticRenderer(options: StaticRendererOptions): StaticRenderer {
	const extensions = resolveExtensions(options.extensions);
	const schema = getSchemaByResolvedExtensions(extensions);

	const allAttributes = getAttributesFromExtensions(extensions);
	const attributesOf = (name: string) => allAttributes.filter(({ type }) => type === name);
	const { nodeExtensions, markExtensions } = splitExtensions(extensions);
	const nodeRenderers = new Map(
		nodeExtensions.map((extension) => [
			extension.name,
			createNodeRenderer(extension, attributesOf(extension.name))
		])
	);
	const markRenderers = new Map(
		markExtensions.map((extension) => [
			extension.name,
			createMarkRenderer(extension, attributesOf(extension.name))
		])
	);

	const topNode = nodeExtensions.find(({ name }) => name === schema.topNodeType.name);
	if (topNode?.config.staticComponent) {
		fail(
			`The top node "${topNode.name}" cannot be a component. Use "as" and "class" to change the wrapper.`
		);
	}

	function renderNode(node: Node): Part {
		const render = nodeRenderers.get(node.type.name);
		if (!render) fail(`No renderer for node "${node.type.name}".`);
		return render(node, renderNodes(node.children));
	}

	/**
	 * Neighbors that share a mark share one element, like in the editor. `depth` counts the marks
	 * already opened around `nodes`.
	 */
	function renderNodes(nodes: readonly Node[], depth = 0): Part[] {
		const parts: Part[] = [];
		let start = 0;
		while (start < nodes.length) {
			const node = nodes[start];
			if (!node) break;
			const mark = node.marks[depth];
			let end = start + 1;
			if (mark) {
				const renderMark = markRenderers.get(mark.type.name);
				if (!renderMark) fail(`No renderer for mark "${mark.type.name}".`);
				if (mark.type.spec.spanning !== false) {
					while (nodes[end]?.marks[depth]?.eq(mark)) end += 1;
				}
				parts.push(renderMark(mark, renderNodes(nodes.slice(start, end), depth + 1)));
			} else {
				parts.push(renderNode(node));
			}
			start = end;
		}
		return collapse(parts);
	}

	return {
		as: options.as ?? 'div',
		class: options.class,
		render(content) {
			if (content === null || content === undefined) return [];
			const root = parseDocument(content, schema);
			return renderNodes(root.type === schema.topNodeType ? root.children : [root]);
		}
	};
}
