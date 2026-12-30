# API

## `createStaticRenderer(options)`

Call it once per set of extensions, outside your components.

```ts
import StarterKit from '@tiptap/starter-kit';
import { createStaticRenderer } from 'svelte-tiptap-static';

export const comments = createStaticRenderer({
	extensions: [StarterKit],
	as: 'section',
	class: 'prose'
});
```

| Option       | Type         | Default  |                                          |
| ------------ | ------------ | -------- | ---------------------------------------- |
| `extensions` | `Extensions` | Required | The Tiptap extensions your content uses. |
| `as`         | `string`     | `'div'`  | The element that wraps the content.      |
| `class`      | `string`     | None     | A class for the wrapper.                 |

## `<TiptapContent>`

```svelte
<script lang="ts">
	import type { JSONContent } from '@tiptap/core';
	import { TiptapContent } from 'svelte-tiptap-static';
	import { comments } from './comments';

	let { body }: { body: JSONContent | null } = $props();
</script>

<TiptapContent renderer={comments} content={body} class="compact" id="latest" />
```

| Prop       | Type                               | Default        |                                                 |
| ---------- | ---------------------------------- | -------------- | ----------------------------------------------- |
| `renderer` | `StaticRenderer`                   | Required       | What `createStaticRenderer` returned.           |
| `content`  | `JSONContent \| null \| undefined` | Required       | Tiptap JSON. Without any, the wrapper is empty. |
| `as`       | `string`                           | The renderer's | Replaces the renderer's wrapper element.        |
| `class`    | Anything Svelte's `class` takes    | None           | Added to the renderer's class.                  |

Any other attribute, like `id` above, goes on the wrapper.

## `staticComponent`

A field on any Tiptap node or mark except the top node, usually `doc`. This package renders the component in place of the extension's `renderHTML`. The Tiptap editor ignores it.

```ts
Mention.extend({ staticComponent: MentionChip });
```

If TypeScript doesn't recognize the field, add `import type {} from 'svelte-tiptap-static'` to the file.

The component's props:

| Prop             | Type              |                                                                           |
| ---------------- | ----------------- | ------------------------------------------------------------------------- |
| `attrs`          | The type you pass | The node's or mark's attributes. [Links are checked](../README.md#links). |
| `children`       | `Snippet`         | Whatever is inside the node or mark.                                      |
| `node` or `mark` | `Node` or `Mark`  | The raw ProseMirror object. `node.textContent` is its plain text.         |

Type them with `NodeComponentProps` or `MarkComponentProps`:

```ts
import type { NodeComponentProps } from 'svelte-tiptap-static';

let { attrs, children }: NodeComponentProps<{ tone: string }> = $props();
```

## `renderer.render(content)`

What `<TiptapContent>` calls for you. It throws if the document can't be rendered, so you can use it to [check one on the server](recipes.md#handling-bad-documents).

## Types

`StaticRendererOptions`, `StaticRenderer`, `TiptapContentProps`, `NodeComponentProps`, `MarkComponentProps`, `NodeComponent`, `MarkComponent` and `Part` are all exported.
