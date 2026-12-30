import { Mark, Node } from '@tiptap/core';
import type { DOMOutputSpec } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import { describe, expect, it } from 'vitest';
import { createStaticRenderer } from '../../src/lib/index.ts';
import { doc, mention, p, text } from '../fixtures/builders.ts';
import { bodyExtensions as extensions } from '../fixtures/extensions.ts';

function renderBox(renderHTML: () => DOMOutputSpec) {
	const Box = Node.create({ name: 'box', group: 'block', content: 'inline*', renderHTML });
	const renderer = createStaticRenderer({ extensions: [StarterKit, Box] });
	return renderer.render(doc({ type: 'box', content: [text('x')] }));
}

describe('empty lines', () => {
	const renderer = createStaticRenderer({ extensions });
	const hardBreak = { type: 'hardBreak' };

	it.each([
		['an empty paragraph', p(), '<p><br/></p>'],
		['a trailing hard break', p(text('a'), hardBreak), '<p>a<br/><br/></p>'],
		['a trailing newline', p(text('a\n')), '<p>a\n<br/></p>'],
		['a hard break in the middle', p(text('a'), hardBreak, text('b')), '<p>a<br/>b</p>'],
		['a node after the last text', p(text('a '), mention('b')), undefined]
	])('%s', (_name, content, expected) => {
		const [html] = renderer.render(doc(content));
		if (expected === undefined) expect(html).not.toContain('<br');
		else expect(html).toBe(expected);
	});
});

describe('escaping', () => {
	const renderer = createStaticRenderer({ extensions });

	it('escapes text', () => {
		expect(renderer.render(doc(p(text('<img src=x onerror=alert(1)> & "q"'))))).toEqual([
			'<p>&lt;img src=x onerror=alert(1)&gt; &amp; "q"</p>'
		]);
		for (const [raw, escaped] of ['<&lt;', '>&gt;', '&&amp;'].map((pair) => [
			pair[0],
			pair.slice(1)
		])) {
			expect(renderer.render(doc(p(text(`a${raw}`))))).toEqual([`<p>a${escaped}</p>`]);
		}
	});

	it('escapes attributes', () => {
		expect(renderer.render(doc(p(mention('"><script>&'))))).toEqual([
			'<p><span id="&quot;&gt;&lt;script&gt;&amp;" class="mention">@"&gt;&lt;script&gt;&amp;</span></p>'
		]);
	});

	it.each([
		'javascript:alert(1)',
		'JaVaScRiPt:alert(1)',
		' java\nscript:alert(1)',
		'data:text/html,x'
	])('leaves the Link extension to block %j', (href) => {
		const [html] = renderer.render(doc(p(text('x', { type: 'link', attrs: { href } }))));
		expect(html).toContain('href=""');
	});

	it('drops event handlers, srcdoc and malformed attribute names', () => {
		const attributes = {
			onclick: 'x()',
			onpointerenter: 'x()',
			SRCDOC: 'x',
			'a"b': 'x',
			'a>b': 'x',
			'a\tb': 'x',
			'a\0b': 'x',
			title: 'ok'
		};
		expect(renderBox(() => ['div', attributes, 0])).toEqual(['<div title="ok">x</div>']);
	});

	it('refuses a tag name that is not one', () => {
		expect(() => renderBox(() => ['img src=x onerror=alert(1)//', 0])).toThrow('Invalid tag name');
	});

	it('refuses a DOM node in place of attributes', () => {
		const spec = ['div', { nodeType: 1 }] as unknown as DOMOutputSpec;
		expect(() => renderBox(() => spec)).toThrow('DOM nodes need a browser');
	});
});

describe('renderHTML output', () => {
	it.each<[string, DOMOutputSpec, string]>([
		[
			'nested specs',
			['div', { class: 'a' }, ['b', 'hi'], ['p', 0]],
			'<div class="a"><b>hi</b><p>x</p></div>'
		],
		['no attributes', ['div', ['p', 0]], '<div><p>x</p></div>'],
		['null attributes', ['div', null, 0], '<div>x</div>'],
		['an uppercase void element', ['div', ['BR'], ['p', 0]], '<div><BR/><p>x</p></div>'],
		[
			'void elements',
			['div', ['img', { src: 'a.png' }], ['p', 0]],
			'<div><img src="a.png"/><p>x</p></div>'
		],
		[
			'empty attributes',
			['div', { a: null, b: undefined, c: false, d: true, e: '', f: 0 }, 0],
			'<div c="false" d="true" e="" f="0">x</div>'
		],
		[
			'namespaces',
			[
				'http://www.w3.org/2000/svg svg',
				['http://www.w3.org/2000/svg use', { 'http://www.w3.org/1999/xlink xlink:href': '#i' }]
			],
			'<svg><use xlink:href="#i"></use></svg>'
		]
	])('handles %s', (_name, spec, html) => {
		expect(renderBox(() => spec)).toEqual([html]);
	});

	it('keeps text inside a mark that has no content hole', () => {
		const Glow = Mark.create({ name: 'glow', renderHTML: () => ['em', { class: 'glow' }] });
		const renderer = createStaticRenderer({ extensions: [StarterKit, Glow] });
		expect(renderer.render(doc(p(text('x', { type: 'glow' }))))).toEqual([
			'<p><em class="glow">x</em></p>'
		]);
	});

	it('puts text in a nested hole of a mark', () => {
		const Glow = Mark.create({ name: 'glow', renderHTML: () => ['em', ['i', 0]] });
		const renderer = createStaticRenderer({ extensions: [StarterKit, Glow] });
		expect(renderer.render(doc(p(text('x', { type: 'glow' }))))).toEqual([
			'<p><em><i>x</i></em></p>'
		]);
	});

	it('gives renderHTML the options and storage of its extension', () => {
		const Badge = Node.create<{ tone: string }, { label: string }>({
			name: 'badge',
			group: 'block',
			addOptions: () => ({ tone: 'none' }),
			addStorage: () => ({ label: 'stored' }),
			renderHTML() {
				return ['div', { class: this.options.tone }, this.storage.label];
			}
		}).configure({ tone: 'loud' });
		const renderer = createStaticRenderer({ extensions: [StarterKit, Badge] });
		expect(renderer.render(doc({ type: 'badge' }))).toEqual(['<div class="loud">stored</div>']);
	});

	it('renders a single node that is not a whole document', () => {
		const renderer = createStaticRenderer({ extensions });
		expect(renderer.render(p(text('x')))).toEqual(['<p>x</p>']);
	});

	it('keeps runs apart when the mark says so', () => {
		const Note = Mark.create({
			name: 'note',
			priority: 1000,
			spanning: false,
			renderHTML: () => ['u', 0]
		});
		const renderer = createStaticRenderer({ extensions: [StarterKit, Note] });
		const note = { type: 'note' };
		expect(renderer.render(doc(p(text('a', note), text('b', note, { type: 'bold' }))))).toEqual([
			'<p><u>a</u><u><strong>b</strong></u></p>'
		]);
	});
});
