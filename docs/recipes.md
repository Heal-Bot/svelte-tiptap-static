# Recipes

## Different rules for titles, posts and comments

Give each its own renderer. This title only takes bold text and mentions, and swaps the paragraph for a `span` because a `p` inside an `h1` isn't valid HTML. `Mention` and `MentionBase` are from the [README](../README.md#using-svelte-components).

```ts
const TitleLine = Paragraph.extend({ renderHTML: () => ['span', 0] });

export const title = createStaticRenderer({
	extensions: [Document, Text, Bold, TitleLine, MentionBase],
	as: 'h1'
});
export const post = createStaticRenderer({ extensions: [StarterKit, Mention], class: 'prose' });
```

## Syntax highlighting

Tiptap only saves the code and its language, so your component has to do the highlighting. Share one `lowlight` with the Tiptap editor so they know the same languages:

```ts
// lowlight.ts
import { common, createLowlight } from 'lowlight';

export const lowlight = createLowlight(common);
```

```svelte
<!-- CodeBlock.svelte -->
<script lang="ts">
	import { toHtml } from 'hast-util-to-html';
	import type { NodeComponentProps } from 'svelte-tiptap-static';
	import { lowlight } from './lowlight';

	let { node, attrs }: NodeComponentProps<{ language: string | null }> = $props();

	// Same as CodeBlockLowlight, which guesses if the language is missing or unknown.
	const tree = $derived(
		attrs.language && lowlight.registered(attrs.language)
			? lowlight.highlight(attrs.language, node.textContent)
			: lowlight.highlightAuto(node.textContent)
	);
</script>

<pre><code class={attrs.language && `language-${attrs.language}`}>{@html toHtml(tree)}</code></pre>
```

Keep the `pre` on one line, because it shows every space and line break you add. Then use it in place of StarterKit's code block:

```ts
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import StarterKit from '@tiptap/starter-kit';
import { createStaticRenderer } from 'svelte-tiptap-static';
import CodeBlock from './CodeBlock.svelte';
import { lowlight } from './lowlight';

const HighlightedCode = CodeBlockLowlight.configure({ lowlight }).extend({
	staticComponent: CodeBlock
});

export const renderer = createStaticRenderer({
	extensions: [StarterKit.configure({ codeBlock: false }), HighlightedCode]
});
```

The class names match the Tiptap editor's, so one theme covers both. If you set `defaultLanguage` on the extension, use it in the component too.

## Keeping fast scrolls smooth

When someone flings through a feed, most of what mounts is gone before they could click it. Show plain icons while they scroll, and swap in the real buttons, tooltips and menus once it settles.

The list tells its components when that happens:

```ts
// settled.svelte.ts
import { getContext, setContext } from 'svelte';

const KEY = Symbol('settled');

export const provideSettled = (settled: () => boolean) => setContext(KEY, settled);

/** `ready` turns true once the list settles, and stays true. Outside a list, it always is. */
export function useSettled() {
	const settled = getContext<(() => boolean) | undefined>(KEY) ?? (() => true);
	let ready = $state(settled());

	// Never set this back to false. Swapping live buttons back to icons on every scroll wastes
	// even more DOM time than mounting them did.
	$effect(() => {
		if (settled()) ready = true;
	});

	return {
		get ready() {
			return ready;
		}
	};
}
```

```svelte
<!-- Feed.svelte -->
<script lang="ts">
	import type { JSONContent } from '@tiptap/core';
	import { TiptapContent } from 'svelte-tiptap-static';
	import { renderer } from './renderer';
	import { provideSettled } from './settled.svelte';

	let { messages }: { messages: { id: string; body: JSONContent }[] } = $props();
	let settled = $state(true);
	let timer: ReturnType<typeof setTimeout> | undefined;

	provideSettled(() => settled);

	// Kept simple: any scroll counts here. In a real list, check the speed and only do this for
	// hard scrolls, so slow scrolling still mounts the real buttons right away.
	function onscroll() {
		settled = false;
		clearTimeout(timer);
		timer = setTimeout(() => (settled = true), 150);
	}
</script>

<div class="feed" {onscroll}>
	<!-- Your virtual list goes here. -->
	{#each messages as message (message.id)}
		<TiptapContent {renderer} content={message.body} />
	{/each}
</div>
```

Only the interactive bit of the component waits:

```svelte
<!-- PullRequest.svelte -->
<script lang="ts">
	import { isAllowedUri } from '@tiptap/extension-link';
	import CopyButton from './CopyButton.svelte';
	import CopyIcon from './CopyIcon.svelte';
	import { useSettled } from './settled.svelte';

	let { attrs }: { attrs: { title: string; url: string } } = $props();
	const list = useSettled();
	// Blocks `javascript:` links, like Tiptap's link extension does.
	const url = $derived(isAllowedUri(attrs.url) ? attrs.url : '');
</script>

<span class="pull-request">
	<a href={url}>{attrs.title}</a>
	{#if list.ready}
		<CopyButton text={url} />
	{:else}
		<CopyIcon />
	{/if}
</span>
```

Make the icon and the button the same size, or the page will shift when they swap.

## Handling bad documents

A document with a node or mark you didn't list throws, and the error says which one and where. Wrap each message in a boundary so one bad document doesn't take down the feed:

```svelte
<svelte:boundary>
	<TiptapContent {renderer} content={message.body} />
	{#snippet failed()}
		<p>This message can't be shown.</p>
	{/snippet}
</svelte:boundary>
```

Svelte's boundaries don't catch errors during SSR by default. On the server, call `renderer.render(json)` in a `try` block before you render the page.
