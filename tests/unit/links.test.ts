import { Node } from '@tiptap/core';
import Link from '@tiptap/extension-link';
import StarterKit from '@tiptap/starter-kit';
import { describe, expect, it } from 'vitest';
import { createStaticRenderer } from '../../src/lib/index.ts';
import type { Part } from '../../src/lib/types.ts';
import { doc, p, text } from '../fixtures/builders.ts';
import Fold from '../fixtures/components/Fold.svelte';
import LinkCard from '../fixtures/components/LinkCard.svelte';

const kit = StarterKit.configure({ link: false });
const LinkWithCard = Link.extend({ staticComponent: LinkCard });

/** The attributes the first component in a document receives. */
function componentAttrs(parts: Part[]): Record<string, unknown> | undefined {
	for (const part of parts) {
		if (typeof part === 'string') continue;
		if (part.kind !== 'element') return part.props.attrs;
		const found = componentAttrs(part.children);
		if (found) return found;
	}
	return undefined;
}

function hrefPassedTo(extension: typeof Link, href: string | null) {
	const renderer = createStaticRenderer({ extensions: [kit, extension] });
	const content = doc(p(text('x', { type: 'link', attrs: { href, title: 'kept' } })));
	return componentAttrs(renderer.render(content));
}

describe('a component on Link', () => {
	it.each(['https://a.b', '/relative', '#hash', 'mailto:a@b.c'])('receives %s', (href) => {
		expect(hrefPassedTo(LinkWithCard, href)).toMatchObject({ href });
	});

	it.each([
		'javascript:alert(1)',
		'JaVaScRiPt:alert(1)',
		' java\nscript:alert(1)',
		'data:text/html,x'
	])('receives an empty href in place of %j', (href) => {
		expect(hrefPassedTo(LinkWithCard, href)).toMatchObject({ href: '' });
	});

	it("follows the app's own rules", () => {
		const strict = LinkWithCard.configure({
			protocols: ['app'],
			isAllowedUri: (url, { defaultValidate }) => defaultValidate(url) && !url.includes('evil')
		});
		expect(hrefPassedTo(strict, 'https://evil.com')).toMatchObject({ href: '' });
		expect(hrefPassedTo(strict, 'app:open')).toMatchObject({ href: 'app:open' });
		expect(hrefPassedTo(LinkWithCard, 'app:open')).toMatchObject({ href: '' });
	});

	it('follows the check when renderHTML wraps the link', () => {
		const wrapped = LinkWithCard.extend({
			renderHTML(props) {
				return ['span', { class: 'outer' }, ['span', this.parent?.(props) ?? 0]];
			}
		});
		expect(hrefPassedTo(wrapped, 'javascript:alert(1)')).toMatchObject({ href: '' });
		expect(hrefPassedTo(wrapped, 'https://a.b')).toMatchObject({ href: 'https://a.b' });
	});

	it('leaves a missing href alone', () => {
		expect(hrefPassedTo(LinkWithCard, null)).toMatchObject({ href: null });
	});
});

it('keeps an href that renderHTML writes under another name', () => {
	const Card = Node.create({
		name: 'card',
		group: 'block',
		addAttributes: () => ({ href: {} }),
		renderHTML: ({ node }) => ['div', { 'data-href': node.attrs.href }],
		staticComponent: Fold
	});
	const renderer = createStaticRenderer({ extensions: [StarterKit, Card] });
	const parts = renderer.render(doc({ type: 'card', attrs: { href: 'https://a.b' } }));
	expect(componentAttrs(parts)).toEqual({ href: 'https://a.b' });
});

it("follows a node's own check too, and needs none", () => {
	const Card = Node.create({
		name: 'card',
		group: 'block',
		addAttributes: () => ({ href: {} }),
		staticComponent: Fold
	});
	const Checked = Card.extend({ renderHTML: () => ['a', { href: '' }] });
	const attrs = (extension: Node) =>
		componentAttrs(
			createStaticRenderer({ extensions: [StarterKit, extension] }).render(
				doc({ type: 'card', attrs: { href: 'https://a.b' } })
			)
		);
	expect(attrs(Checked)).toEqual({ href: '' });
	expect(attrs(Card)).toEqual({ href: 'https://a.b' });
});
