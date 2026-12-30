import { type Extensions, getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import {
	domOutputSpecToHTMLString,
	renderJSONContentToString,
	renderToElement,
	serializeChildrenToHTMLString
} from '@tiptap/static-renderer';

type RenderDocument = (context: { content: Node }) => string;

const escapeText = (value: string) =>
	value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * `renderToHTMLString` without its setup, which it repeats on every call. Tiptap has no option for
 * this, so it captures the function that `renderToElement` builds and normally throws away.
 */
export function createReusedTiptapHtml(extensions: Extensions): (content: JSONContent) => string {
	const schema = getSchema(extensions);
	let render: RenderDocument | undefined;
	renderToElement<string>({
		renderer: (options) => {
			const renderDocument = renderJSONContentToString(options);
			render = renderDocument;
			return renderDocument;
		},
		domOutputSpecToElement: domOutputSpecToHTMLString,
		mapDefinedTypes: {
			doc: ({ children }) => serializeChildrenToHTMLString(children),
			text: ({ node }) => escapeText(node.text ?? '')
		},
		content: schema.topNodeType.create(),
		extensions
	});
	if (!render) throw new Error('Tiptap did not build a renderer.');
	const renderDocument = render;
	return (content) => renderDocument({ content: Node.fromJSON(schema, content) });
}
