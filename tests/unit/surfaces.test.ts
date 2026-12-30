import type { ClassValue } from 'svelte/elements';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { TiptapContent } from '../../src/lib/index.ts';
import { doc, p, text } from '../fixtures/builders.ts';
import { greeting } from '../fixtures/documents.ts';
import { surfaces } from '../fixtures/renderers.ts';
import { stripComments } from './markup.ts';

describe('surfaces', () => {
	it('gives a title valid heading markup', () => {
		const { body } = render(TiptapContent, {
			props: { renderer: surfaces.title, content: greeting, class: 'large' }
		});
		expect(stripComments(body)).toBe(
			'<h1 class="title large"><span>Hello <span id="ada" class="mention">@ada</span><strong> &amp; welcome</strong></span></h1>'
		);
	});

	it.each([greeting, doc(p(text('x')))])('lets "as" replace the renderer tag', (content) => {
		const { body } = render(TiptapContent, {
			props: { renderer: surfaces.title, content, as: 'h2' }
		});
		expect(stripComments(body)).toMatch(/^<h2 class="title">.*<\/h2>$/);
	});

	it('restyles a node through Tiptap without leaving the HTML path', () => {
		expect(surfaces.title.render(doc(p(text('x'))))).toEqual(['<span>x</span>']);
	});

	it('rejects a node that only another surface allows', () => {
		const content = doc({ type: 'heading', attrs: { level: 1 }, content: [text('x')] });
		expect(surfaces.body.render(content)).toEqual(['<h1>x</h1>']);
		expect(() => surfaces.title.render(content)).toThrow(
			'Unknown node "heading" at content.content[0]'
		);
	});
});

it.each<[ClassValue | undefined, string]>([
	['wide', 'title wide'],
	[['wide', false, 'tall'], 'title wide tall'],
	[{ wide: true, tall: false }, 'title wide'],
	[undefined, 'title']
])('adds class %j to the renderer class', (value, expected) => {
	const { body } = render(TiptapContent, {
		props: { renderer: surfaces.title, content: null, class: value }
	});
	expect(stripComments(body)).toBe(`<h1 class="${expected}"></h1>`);
});

describe('empty content', () => {
	it.each([null, undefined])('renders an empty wrapper for %s', (content) => {
		expect(surfaces.body.render(content)).toEqual([]);
		const { body } = render(TiptapContent, { props: { renderer: surfaces.title, content } });
		expect(stripComments(body)).toBe('<h1 class="title"></h1>');
	});
});
