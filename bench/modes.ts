import { type AnyExtension, Editor, type JSONContent } from '@tiptap/core';
import { renderToHTMLString } from '@tiptap/static-renderer';
import { flushSync, mount, unmount } from 'svelte';
import { createStaticRenderer } from '../src/lib/index.ts';
import RawList from './components/RawList.svelte';
import StaticList from './components/StaticList.svelte';
import {
	editorExtensions,
	plainExtensions,
	staticExtensions,
	unusedExtensions
} from './extensions.ts';
import { type Content, fixtures, type ScenarioName, scenarios } from './fixtures.ts';
import { type Row, summarize } from './stats.ts';
import { createReusedTiptapHtml } from './tiptapHtml.ts';

type Unmount = () => void;
type Mount = (target: HTMLElement, documents: JSONContent[]) => Unmount;
/** Gets every document up front, for setup that should not be timed. */
type Mode = (documents: JSONContent[], unused: AnyExtension[]) => Mount;

const mountHtml =
	(toHtml: (content: JSONContent) => string): Mount =>
	(target, documents) => {
		const list = mount(RawList, { target, props: { documents, toHtml } });
		flushSync();
		return () => void unmount(list);
	};

const modes = {
	/** The lower limit: the HTML exists before the timer starts. */
	'pregenerated HTML': (documents) => {
		const toHtml = createReusedTiptapHtml(plainExtensions);
		const html = new Map(documents.map((content) => [content, toHtml(content)]));
		return mountHtml((content) => html.get(content) ?? '');
	},
	'Tiptap renderToHTMLString': () =>
		mountHtml((content) => renderToHTMLString({ content, extensions: plainExtensions })),
	'Tiptap HTML, set up once': () => mountHtml(createReusedTiptapHtml(plainExtensions)),
	'read-only editor': (_documents, unused) => (target, documents) => {
		const extensions = [...editorExtensions, ...unused];
		const mounted = documents.map((content) => {
			const element = document.createElement('div');
			element.className = 'prose';
			target.append(element);
			const editor = new Editor({
				element,
				extensions,
				content,
				editable: false
			});
			return { editor, element };
		});
		flushSync();
		return () => {
			for (const { editor, element } of mounted) {
				editor.destroy();
				element.remove();
			}
		};
	},
	'svelte-tiptap-static': (_documents, unused) => {
		const renderer = createStaticRenderer({ extensions: [...staticExtensions, ...unused] });
		return (target, documents) => {
			const list = mount(StaticList, { target, props: { renderer, documents } });
			flushSync();
			return () => void unmount(list);
		};
	}
} satisfies Record<string, Mode>;

export type ModeName = keyof typeof modes;
export const baseline: ModeName = 'svelte-tiptap-static';

/** Raw HTML cannot hold components, and nobody needs an editor for content without them. */
export const comparisons: Record<Content, ModeName[]> = {
	static: [
		'pregenerated HTML',
		'Tiptap renderToHTMLString',
		'Tiptap HTML, set up once',
		'svelte-tiptap-static'
	],
	interactive: ['read-only editor', 'svelte-tiptap-static']
};

interface MeasureOptions {
	mode: ModeName;
	content: Content;
	scenario: ScenarioName;
	target: HTMLElement;
	/** How many extensions to add that the documents don't use. Only for interactive content. */
	unusedCount?: number;
	/** Sees the posts that are on screen at the end. */
	inspect?: (target: HTMLElement) => void;
}

/** Milliseconds to mount the posts of a scenario and lay them out. */
export function measure({
	mode,
	content,
	scenario,
	target,
	unusedCount = 0,
	inspect
}: MeasureOptions): number {
	const { visible, scrolled, documents: kind } = scenarios[scenario];
	const documents = fixtures[content][kind].slice(0, visible + scrolled);
	const mountPosts = modes[mode](documents, unusedExtensions.slice(0, unusedCount));
	const mounted: Unmount[] = [];

	target.replaceChildren();
	if (scrolled > 0) {
		for (const post of documents.slice(0, visible)) mounted.push(mountPosts(target, [post]));
	}
	void target.offsetHeight;
	globalThis.gc?.();

	const start = performance.now();
	if (scrolled > 0) {
		for (const post of documents.slice(visible)) {
			mounted.shift()?.();
			mounted.push(mountPosts(target, [post]));
			void target.offsetHeight;
		}
	} else {
		mounted.push(mountPosts(target, documents));
		void target.offsetHeight;
	}
	const elapsed = performance.now() - start;

	inspect?.(target);
	for (const unmountPosts of mounted) unmountPosts();
	target.replaceChildren();
	return elapsed;
}

/**
 * The first 10 posts on a page that has run nothing yet, setup included. Only the first call on a
 * page counts, because after that the browser has compiled the code.
 */
export function measureFirstLoad(mode: ModeName, target: HTMLElement): number {
	const documents = fixtures.interactive.posts.slice(0, 10);
	const start = performance.now();
	modes[mode](documents, [])(target, documents);
	void target.offsetHeight;
	return performance.now() - start;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

interface CompareOptions extends Omit<MeasureOptions, 'mode' | 'inspect'> {
	rounds: number;
	warmup: number;
}

/** Rotates the order every round and reverses every other one, so no mode has a fixed neighbor. */
export async function compare({ rounds, warmup, ...options }: CompareOptions): Promise<Row[]> {
	const { content, scenario } = options;
	const names = comparisons[content];
	const samples = new Map<string, number[]>(names.map((mode) => [mode, []]));
	for (let round = -warmup; round < rounds; round += 1) {
		const offset = (round + warmup) % names.length;
		const order = [...names.slice(offset), ...names.slice(0, offset)];
		if (round % 2) order.reverse();
		for (const mode of order) {
			const elapsed = measure({ ...options, mode });
			if (round >= 0) samples.get(mode)?.push(elapsed);
			await nextFrame();
		}
	}
	return summarize({ content, scenario, samples, baseline });
}
