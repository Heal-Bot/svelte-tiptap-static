import { Editor, type JSONContent } from '@tiptap/core';
import { flushSync, hydrate, mount } from 'svelte';
import { type StaticRenderer, TiptapContent } from '../../../../src/lib/index.ts';
import {
	diagram,
	flags,
	markRuns,
	spacing,
	starterKitDocuments,
	tasks,
	tasksWithMention,
	withEmptyLines
} from '../../../fixtures/documents.ts';
import { editorExtensions } from '../../../fixtures/extensions.ts';
import { asElements, asHtml, asPlainElements } from '../../../fixtures/renderers.ts';

function attributesOf(root: Element, selector: string): Record<string, string>[] {
	return [...root.querySelectorAll(selector)].map((element) =>
		Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]))
	);
}

const attributeCases = {
	flags: ['section', flags],
	tasks: ['li', tasksWithMention],
	paragraphs: ['p', tasksWithMention]
} as const;

/** One element's attributes from the editor, an HTML string, a mount and a hydrated server render. */
export function attributesByPath(name: keyof typeof attributeCases, serverHtml: string) {
	const [selector, content] = attributeCases[name];
	const hosts = {
		html: document.createElement('div'),
		mounted: document.createElement('div'),
		hydrated: document.createElement('div')
	};
	hosts.html.innerHTML = asHtml.render(content).join('');
	mount(TiptapContent, { target: hosts.mounted, props: { renderer: asElements, content } });
	hosts.hydrated.innerHTML = serverHtml;
	const before = hosts.hydrated.querySelector(selector);
	hydrate(TiptapContent, { target: hosts.hydrated, props: { renderer: asElements, content } });
	flushSync();
	const editor = new Editor({ extensions: editorExtensions, content });
	const reference = document.createElement('div');
	reference.innerHTML = editor.getHTML();
	editor.destroy();
	return {
		editor: attributesOf(reference, selector),
		html: attributesOf(hosts.html, selector),
		mounted: attributesOf(hosts.mounted, selector),
		hydrated: attributesOf(hosts.hydrated, selector),
		keptNode: before !== null && before === hosts.hydrated.querySelector(selector)
	};
}

/** Every element's name and namespace, as the editor draws it, as HTML and with a component inside. */
export function svgNamespaces() {
	const namesIn = (host: Element) =>
		// The editor adds its own `img` and `br` after a trailing mention.
		[...host.querySelectorAll('svg, svg :not(img, br)')].map(
			({ localName, namespaceURI }) => `${localName} ${namespaceURI}`
		);
	const editorHost = document.createElement('div');
	const editor = new Editor({
		element: editorHost,
		extensions: editorExtensions,
		content: diagram('diagram')
	});
	const expected = namesIn(editorHost);
	editor.destroy();
	const mounted = (renderer: StaticRenderer, content: JSONContent) => {
		const target = document.createElement('div');
		mount(TiptapContent, { target, props: { renderer, content } });
		flushSync();
		return namesIn(target);
	};
	return {
		expected,
		actual: (['diagram', 'plainDiagram'] as const).flatMap((type) =>
			[asHtml, asPlainElements].map((renderer) => mounted(renderer, diagram(type)))
		)
	};
}

/** Our HTML and a real editor's, both read back through the browser's parser. */
export function compareWithEditor() {
	return Object.entries({ ...starterKitDocuments, ...markRuns, tasks }).map(([name, content]) => {
		const host = document.createElement('div');
		host.innerHTML = asHtml.render(content).join('');
		const editor = new Editor({ extensions: editorExtensions, content });
		const expected = editor.getHTML();
		editor.destroy();
		return { name, ours: host.innerHTML, editor: withEmptyLines(expected, '<br>') };
	});
}

/** The same documents as the editor's DOM, one HTML string and mounted parts, under the editor's CSS. */
export function layoutUnderEditorCss() {
	const style = document.createElement('style');
	style.textContent = '.ProseMirror { white-space: break-spaces; width: 400px; }';
	document.head.append(style);
	const measure = (host: HTMLElement) => {
		const result = { text: host.textContent, height: host.getBoundingClientRect().height };
		host.remove();
		return result;
	};
	const mounted = (renderer: StaticRenderer, content: JSONContent) => {
		const host = document.createElement('div');
		document.body.append(host);
		mount(TiptapContent, { target: host, props: { renderer, content, class: 'ProseMirror' } });
		flushSync();
		return measure(host);
	};
	return Object.entries(spacing).map(([name, content]) => {
		const host = document.createElement('div');
		document.body.append(host);
		const editor = new Editor({
			element: host,
			extensions: editorExtensions,
			content,
			injectCSS: false
		});
		const reference = measure(host);
		editor.destroy();
		return {
			name,
			reference,
			html: mounted(asHtml, content),
			elements: mounted(asPlainElements, content)
		};
	});
}
