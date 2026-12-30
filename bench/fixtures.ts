import type { JSONContent } from '@tiptap/core';
import { doc, mention, p, text } from '../tests/fixtures/builders.ts';

const words =
	'the build is green again after we moved the cache behind a flag and nobody noticed the slower path until this morning'.split(
		' '
	);

function sentence(seed: number, length: number): string {
	return Array.from({ length }, (_, index) => words[(seed * 7 + index * 3) % words.length]).join(
		' '
	);
}

/** Added to a sentence only when the content is interactive. */
const mentions = (interactive: boolean, seed: number): JSONContent[] =>
	interactive ? [mention(`user${seed}`), text(' ')] : [];

const message = (seed: number, interactive: boolean): JSONContent =>
	doc(
		p(
			text(`${sentence(seed, 8)} `),
			text(sentence(seed + 1, 2), { type: 'bold' }),
			text(` ${sentence(seed + 2, 5)} `),
			...mentions(interactive, seed),
			text(sentence(seed + 3, 2), { type: 'link', attrs: { href: `https://example.com/${seed}` } })
		)
	);

const listItem = (seed: number): JSONContent => ({
	type: 'listItem',
	content: [p(text(`${sentence(seed, 6)} `), text(sentence(seed, 2), { type: 'code' }))]
});

function post(seed: number, interactive: boolean): JSONContent {
	const sections = Array.from({ length: 6 }, (_, index): JSONContent[] => {
		const at = seed * 100 + index * 10;
		return [
			{ type: 'heading', attrs: { level: 2 }, content: [text(sentence(at, 4))] },
			p(
				text(`${sentence(at, 30)} `),
				text(sentence(at + 1, 4), { type: 'bold' }, { type: 'italic' }),
				text(` ${sentence(at + 2, 12)} `),
				...mentions(interactive, index)
			),
			{ type: 'bulletList', content: [1, 2, 3, 4].map((offset) => listItem(at + offset)) },
			{ type: 'blockquote', content: [p(text(sentence(at + 5, 20)))] },
			{ type: 'codeBlock', attrs: { language: 'ts' }, content: [text(sentence(at + 6, 24))] }
		];
	});
	return doc(...sections.flat());
}

const pullRequest = (seed: number): JSONContent => ({
	type: 'pullRequest',
	attrs: { title: sentence(seed, 5), status: seed % 2 ? 'open' : 'merged' }
});

// Inline, so the benchmark never waits for the network.
const image = (seed: number): JSONContent => ({
	type: 'image',
	attrs: {
		src: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
		alt: sentence(seed, 4)
	}
});

/** A few paragraphs and a list, with up to four components. */
const update = (seed: number, interactive: boolean): JSONContent =>
	doc(
		p(text(`${sentence(seed, 25)} `), ...mentions(interactive, seed)),
		...(interactive && seed % 2 ? [pullRequest(seed)] : []),
		p(text(`${sentence(seed + 1, 18)} `), ...mentions(interactive && seed % 3 === 0, seed + 1)),
		{ type: 'bulletList', content: [1, 2, 3].map((offset) => listItem(seed + offset)) },
		...(interactive && seed % 3 === 0 ? [image(seed)] : [])
	);

/** One letter per post: short, medium or long. Every ten posts have a similar mix. */
const sizes = 'smslsmsmlsmsmslsmsms';

function mixedPost(seed: number, interactive: boolean): JSONContent {
	const size = sizes[seed % sizes.length];
	if (size === 's') return message(seed, interactive && seed % 3 === 0);
	if (size === 'm') return update(seed, interactive);
	const long = post(seed, interactive);
	return interactive ? doc(...(long.content ?? []), pullRequest(seed), image(seed)) : long;
}

/** Short like a chat message. A third mention someone, and every tenth has a pull request. */
function chatMessage(seed: number, interactive: boolean): JSONContent {
	const { content = [] } = message(seed, interactive && seed % 3 === 0);
	return doc(...content, ...(interactive && seed % 10 === 0 ? [pullRequest(seed)] : []));
}

const list = (length: number, create: (seed: number) => JSONContent) =>
	Array.from({ length }, (_, index) => create(index));

const documents = (interactive: boolean) => ({
	posts: list(100, (seed) => mixedPost(seed, interactive)),
	messages: list(100, (seed) => chatMessage(seed, interactive))
});

/** The same documents, without and with nodes that mount as Svelte components. */
export const fixtures = { static: documents(false), interactive: documents(true) };

interface Scenario {
	documents: 'posts' | 'messages';
	/** Documents on screen at the same time. */
	visible: number;
	/** Documents that then scroll in one by one, each replacing the oldest one. */
	scrolled: number;
}

export const scenarios = {
	'10 posts': { documents: 'posts', visible: 10, scrolled: 0 },
	'100 posts': { documents: 'posts', visible: 100, scrolled: 0 },
	'Scroll 30 posts': { documents: 'posts', visible: 10, scrolled: 30 },
	'50 messages': { documents: 'messages', visible: 50, scrolled: 0 },
	'Scroll 50 messages': { documents: 'messages', visible: 50, scrolled: 50 }
} satisfies Record<string, Scenario>;

export type Content = keyof typeof fixtures;
export type ScenarioName = keyof typeof scenarios;
export const scenarioNames = Object.keys(scenarios) as ScenarioName[];
