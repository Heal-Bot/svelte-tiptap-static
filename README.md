# svelte-tiptap-static

Show saved [Tiptap](https://tiptap.dev) content in Svelte 5 without loading the Tiptap editor.

![Typing in a Tiptap editor while svelte-tiptap-static renders the same content beside it. Its mentions and PR card are Svelte components you can click.](docs/demo.webp)

If your content is plain rich text, Tiptap's static HTML renderer will do. But it can't display an interactive Svelte component. The moment you want a mention with a hover card, a block that pulls in a GitHub PR's status, or an image that opens in a lightbox, you're back to mounting a read-only Tiptap editor for every comment on the page.

At [Reintersect](https://reintersect.com/) we rendered a lot of rich text, and every millisecond spent on Tiptap content slowed page loads or made scrolling hitch, even with virtualization. This package is adapted from that work. It turns your document into plain HTML and mounts islands of interactive Svelte components where you need them.

With interactive components, a screen of 10 posts mounts about 3x faster than it does with read-only Tiptap editors (2.7 ms vs 8.7 ms). For 50 chat messages, it's more than 10x faster (2.3 ms vs 26.3 ms). The more extensions you use, the bigger the gap: add 25 and it's about 4x for the posts and 18x for the messages. ([Benchmarks](#benchmarks))

It uses the Tiptap extensions you already have, works with SSR and hydration, and is tested against the real Tiptap editor so your content looks the same in both.

> Not on npm yet.

## Quick start

```bash
pnpm add svelte-tiptap-static @tiptap/core @tiptap/pm @tiptap/starter-kit
```

Create the renderer once, outside your components. Setting up the extensions is the slow part.

```ts
// renderer.ts
import StarterKit from '@tiptap/starter-kit';
import { createStaticRenderer } from 'svelte-tiptap-static';

export const renderer = createStaticRenderer({ extensions: [StarterKit] });
```

Then hand it the JSON you saved from `editor.getJSON()`:

```svelte
<script lang="ts">
	import { TiptapContent } from 'svelte-tiptap-static';
	import { renderer } from './renderer';

	let { post } = $props();
</script>

<TiptapContent {renderer} content={post.body} class="prose" />
```

You'll need Svelte 5.16+ and Tiptap 3.0.1+. Every option is in the [API docs](docs/api.md).

## Using Svelte components

Add a `staticComponent` to any node or mark, and it renders with that instead of HTML. If the extension comes from a package, extend it:

```ts
// mention.ts
import { Mention as MentionBase } from '@tiptap/extension-mention';
import MentionChip from './MentionChip.svelte';

export const Mention = MentionBase.extend({ staticComponent: MentionChip });
```

```svelte
<!-- MentionChip.svelte -->
<script lang="ts">
	let { attrs }: { attrs: { id: string } } = $props();
	let open = $state(false);
</script>

<button onclick={() => (open = !open)}>@{attrs.id}</button>
```

If it's your own, put it right in the definition:

```ts
// callout.ts
import { Node } from '@tiptap/core';
import Callout from './Callout.svelte';

export const CalloutNode = Node.create({
	name: 'callout',
	group: 'block',
	content: 'block+',
	parseHTML: () => [{ tag: 'aside' }],
	renderHTML: () => ['aside', 0],
	staticComponent: Callout
});
```

Then list them like any other extension:

```ts
createStaticRenderer({ extensions: [StarterKit, Mention, CalloutNode] });
```

Your component gets `attrs`, `children`, and the ProseMirror `node` or `mark`. If a server or a React app uses the same extension, [keep Svelte in a separate file](docs/sharing-extensions.md).

### Replacing something in StarterKit

Turn off StarterKit's copy first, just like Tiptap normally requires:

```ts
const extensions = [
	StarterKit.configure({ link: false }),
	Link.extend({ staticComponent: LinkPreview })
];
```

### Links

Tiptap's link extension blocks `javascript:` URLs, and your component gets the same protection. If the extension rejects a URL, `attrs.href` is empty:

```svelte
<!-- LinkPreview.svelte -->
<script lang="ts">
	import type { MarkComponentProps } from 'svelte-tiptap-static';

	let { attrs, children }: MarkComponentProps<{ href: string }> = $props();
</script>

<a href={attrs.href}>{@render children()}</a>
```

`mark.attrs.href` is still the original URL, so don't use that one.

URLs on nodes you write aren't checked, so someone could save a `javascript:` link in one. Run them through Tiptap's own check first:

```svelte
<script lang="ts">
	import { isAllowedUri } from '@tiptap/extension-link';

	let { attrs }: { attrs: { title: string; url: string } } = $props();
	const url = $derived(isAllowedUri(attrs.url) ? attrs.url : '');
</script>

<a href={url}>{attrs.title}</a>
```

### Node views

The Tiptap editor ignores `staticComponent` and still uses `addNodeView`, usually through something like [`svelte-tiptap`](https://github.com/sibiraj-s/svelte-tiptap). Static and live components can [share the same display component](docs/node-views.md) if you keep the editor logic in a wrapper.

## Guides

- [API](docs/api.md)
- [Sharing components with your Tiptap editor](docs/node-views.md)
- [Keeping Svelte out of your schema](docs/sharing-extensions.md)
- [Different rules for titles, posts and comments](docs/recipes.md#different-rules-for-titles-posts-and-comments)
- [Syntax highlighting](docs/recipes.md#syntax-highlighting)
- [Keeping fast scrolls smooth](docs/recipes.md#keeping-fast-scrolls-smooth)
- [Handling bad documents](docs/recipes.md#handling-bad-documents)

## Things to know

- Tiptap's editor keeps repeated spaces and line breaks with CSS. Put `white-space: break-spaces` on your content class or they'll collapse. If that leaves gaps inside one of your components, set `white-space: normal` on its root.
- Empty lines have a `<br>` in them, like in the Tiptap editor, so they keep their height. Tiptap's `renderToHTMLString` leaves them empty and they collapse.
- Syntax highlighting, placeholders and collaboration cursors won't show up. Tiptap plugins draw those in the live editor, and they're never saved. You can [highlight code in a component](docs/recipes.md#syntax-highlighting).
- A link with a bold word in it is one `<a>`, like in the Tiptap editor. Tiptap's `renderToHTMLString` splits it into several, so the HTML won't be identical if you're switching from that.
- Tiptap nodes don't have a distinct ID, so Svelte matches components by position. If a post is edited while it's on screen, open menus and other component state can end up on the wrong component. Wrap `TiptapContent` in `{#key post.updatedAt}` to reset them on each edit.
- `on…` attributes and `srcdoc` are dropped from whatever `renderHTML` returns.

## Benchmarks

Time to mount content and lay it out. Lower is better. The posts are short, medium and long, with up to eight mentions, PR status blocks and image lightboxes in each. The chat messages are one short paragraph, and some have a mention or a PR. Scrolling swaps in new ones one at a time, like a virtual list, and keeps 10 posts or 50 messages on the page.

Medians on an Apple M4 Max in headless Chromium 147. Run `pnpm bench` to try it yourself.

### With interactive components

|                         | 10 posts | 100 posts | Scroll 30 posts | 50 messages | Scroll 50 messages |
| ----------------------- | -------: | --------: | --------------: | ----------: | -----------------: |
| Read-only Tiptap editor |   8.7 ms |   67.4 ms |         19.5 ms |     26.3 ms |            28.4 ms |
| `svelte-tiptap-static`  |   2.7 ms |   18.0 ms |          6.0 ms |      2.3 ms |             3.4 ms |

Those times are after a warmup. On a fresh page, the first 10 posts take 13 ms including setup, and 25 ms with read-only editors.

### Plain rich text

Without components, this package beats Tiptap's built-in HTML renderer and comes close to an optimized version of it:

|                                        | 10 posts | 100 posts | Scroll 30 posts | 50 messages | Scroll 50 messages |
| -------------------------------------- | -------: | --------: | --------------: | ----------: | -----------------: |
| Tiptap `renderToHTMLString`            |   4.6 ms |   30.9 ms |          9.8 ms |     10.5 ms |            11.2 ms |
| Tiptap `renderToHTMLString`, optimized |   2.1 ms |   12.0 ms |          4.1 ms |      1.4 ms |             2.3 ms |
| `svelte-tiptap-static`                 |   2.1 ms |   12.5 ms |          4.3 ms |      1.7 ms |             2.7 ms |
| Pregenerated HTML                      |   1.5 ms |    9.0 ms |          3.1 ms |      0.7 ms |             1.7 ms |

`renderToHTMLString` rebuilds the schema and renderer on every call, and has no option to reuse them. The optimized version [works around that](bench/tiptapHtml.ts).

### With more extensions

Every Tiptap editor sets up its whole extension list again, so the gap grows as you add more. This package does it once. These are the interactive posts and messages again, with simple extra nodes that the content never uses:

| Extra extensions | 10 posts, editors | 10 posts, this package | 50 messages, editors | 50 messages, this package |
| ---------------: | ----------------: | ---------------------: | -------------------: | ------------------------: |
|                0 |     8.7 ms (3.2x) |                 2.7 ms |        26.3 ms (11x) |                    2.3 ms |
|               10 |    10.1 ms (3.6x) |                 2.8 ms |        32.7 ms (14x) |                    2.4 ms |
|               25 |    10.6 ms (4.2x) |                 2.5 ms |        38.9 ms (18x) |                    2.2 ms |
|               50 |    14.1 ms (5.3x) |                 2.6 ms |        56.8 ms (23x) |                    2.5 ms |

It's easy to end up with a list that long. At Reintersect, [our posts](https://github.com/brunostjohn/reintersect/blob/9ebf124e7e546b86137c6678f03871232cb0412c/packages/tiptap-svelte/src/svelte/readOnlyPresets/presets.ts) used 23 extensions on top of StarterKit.

## Development

You'll need Node 22.18 or newer.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

| Command            |                                                  |
| ------------------ | ------------------------------------------------ |
| `pnpm check`       | Lint, types, tests, build and a test install     |
| `pnpm test:compat` | Tests against Tiptap 3.0.1, the oldest supported |
| `pnpm bench`       | Benchmarks                                       |

## License

[MIT](LICENSE)
