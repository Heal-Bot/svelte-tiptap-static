import { readFile } from 'node:fs/promises';
import { Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { createStaticRenderer, TiptapContent } from '../../src/lib/index.ts';
import { doc, mention, p, text } from '../fixtures/builders.ts';
import MentionChip from '../fixtures/components/MentionChip.svelte';
import NodeInfo from '../fixtures/components/NodeInfo.svelte';
import { greeting, markRuns, rich } from '../fixtures/documents.ts';
import {
	ChipMention,
	bodyExtensions as extensions,
	Mention,
	SameMarkupMention
} from '../fixtures/extensions.ts';
import { surfaces } from '../fixtures/renderers.ts';
import { stripComments } from './markup.ts';

describe('components', () => {
	it('joins static neighbors around a component', () => {
		const parts = surfaces.body.render(rich);
		expect(parts.filter((part) => typeof part === 'string')).toHaveLength(2);
		expect(parts.map((part) => (typeof part === 'string' ? 'html' : part.kind))).toEqual([
			'html',
			'element',
			'node',
			'element',
			'html'
		]);
	});

	it('takes the component from the definition or from extend, and keeps it through both', () => {
		const Defined = Node.create({
			name: 'mention',
			group: 'inline',
			inline: true,
			staticComponent: MentionChip
		});
		const kindOf = (extension: Node) =>
			createStaticRenderer({ extensions: [StarterKit, extension] })
				.render(doc(p(mention('ada'))))
				.map((part) => (typeof part === 'string' ? 'html' : part.kind));

		for (const extension of [
			Defined,
			ChipMention,
			ChipMention.configure({ HTMLAttributes: {} }),
			ChipMention.extend({ priority: 1 })
		]) {
			expect(kindOf(extension)).toEqual(['element']);
		}
		expect(kindOf(Mention)).toEqual(['html']);
		expect(kindOf(ChipMention.extend({ staticComponent: undefined }))).toEqual(['html']);
	});

	it('adds no whitespace: a component with the same markup gives the same HTML', () => {
		const content = doc(p(text('a '), mention('ada'), text(' b'), mention('bob')), p(text('c')));
		const asHtml = render(TiptapContent, {
			props: { renderer: createStaticRenderer({ extensions }), content }
		});
		const asComponent = render(TiptapContent, {
			props: {
				renderer: createStaticRenderer({ extensions: [StarterKit, SameMarkupMention] }),
				content
			}
		});
		expect(stripComments(asComponent.body)).toBe(stripComments(asHtml.body));
	});

	it.each(['Parts', 'TiptapContent'])(
		'adds no whitespace when an app compiles %s with preserveWhitespace',
		async (name) => {
			const file = new URL(`../../src/lib/components/${name}.svelte`, import.meta.url);
			const source = await readFile(file, 'utf8');
			for (const generate of ['client', 'server'] as const) {
				const [preserved, normal] = [true, false].map(
					(preserveWhitespace) => compile(source, { generate, preserveWhitespace }).js.code
				);
				expect(preserved).toBe(normal);
			}
		}
	);

	it('needs no editor or node-view wrapper', () => {
		const { body } = render(TiptapContent, {
			props: { renderer: surfaces.body, content: greeting }
		});
		expect(stripComments(body)).toContain('<button type="button" class="chip">@ada 0</button>');
		expect(body).not.toContain('data-node-view-wrapper');
	});

	it('passes the ProseMirror node to a node component', () => {
		const renderer = createStaticRenderer({
			extensions: [StarterKit, Mention.extend({ staticComponent: NodeInfo })]
		});
		const { body } = render(TiptapContent, {
			props: { renderer, content: doc(p(mention('ada'))) }
		});
		expect(stripComments(body)).toContain('<b>mention</b>');
	});

	it('mounts a component mark once, whatever formatting is inside it', () => {
		const { body } = render(TiptapContent, {
			props: { renderer: surfaces.body, content: markRuns.boldInLink }
		});
		expect(body.match(/data-mark="link"/g)).toHaveLength(1);
		expect(stripComments(body)).toContain('one <strong>two</strong> three');
	});

	it('mounts a component mark for each different link', () => {
		const { body } = render(TiptapContent, {
			props: { renderer: surfaces.body, content: markRuns.differentLinks }
		});
		expect(body.match(/data-mark="link"/g)).toHaveLength(2);
	});
});
