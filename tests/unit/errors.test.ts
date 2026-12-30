import { type JSONContent, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { describe, expect, it } from 'vitest';
import { createStaticRenderer } from '../../src/lib/index.ts';
import { doc, p, text } from '../fixtures/builders.ts';
import MentionChip from '../fixtures/components/MentionChip.svelte';
import { bodyExtensions as extensions } from '../fixtures/extensions.ts';

describe('errors', () => {
	const renderer = createStaticRenderer({ extensions });

	it('starts messages with the package name', () => {
		expect(() => renderer.render(doc({ type: 'poll' }))).toThrow(/^\[svelte-tiptap-static\] /);
	});

	it('names an unknown node or mark and where it is', () => {
		expect(() => renderer.render(doc(p(text('a')), { type: 'poll' }))).toThrow(
			'Unknown node "poll" at content.content[1]'
		);
		expect(() => renderer.render(doc(p(text('a', { type: 'glow' }))))).toThrow(
			'Unknown mark "glow" at content.content[0].content[0]'
		);
	});

	it.each<[string, unknown, string]>([
		['a JSON string', '{"type":"doc"}', 'content is a string'],
		['an empty string', '', 'content is a string'],
		['an array', [p(text('a'))], 'Expected an object with a "type" at content'],
		['an object without a type', {}, 'Expected an object with a "type" at content'],
		['a null child', { type: 'doc', content: [null] }, 'at content.content[0]'],
		[
			'content that is not a list',
			{ type: 'doc', content: 'x' },
			'Expected a list at content.content'
		],
		[
			'a mark that is a string',
			doc(p({ type: 'text', text: 'a', marks: ['bold'] as never })),
			'at content.content[0].content[0].marks[0]'
		],
		[
			'an empty text node',
			doc(p(text('a'), text(''))),
			'Empty text node at content.content[0].content[1]'
		]
	])('explains %s', (_name, content, message) => {
		expect(() => renderer.render(content as JSONContent)).toThrow(message);
	});

	it('rejects a component on the top node', () => {
		const Doc = Node.create({
			name: 'doc',
			topNode: true,
			content: 'block+',
			staticComponent: MentionChip
		});
		const kit = StarterKit.configure({ document: false });
		expect(() => createStaticRenderer({ extensions: [kit, Doc] })).toThrow('top node "doc"');
	});

	it('explains a node without renderHTML', () => {
		const Bare = Node.create({ name: 'bare', group: 'block' });
		const bare = createStaticRenderer({ extensions: [StarterKit, Bare] });
		expect(() => bare.render(doc({ type: 'bare' }))).toThrow('Node "bare" has no renderHTML');
	});
});
