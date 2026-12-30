# Sharing components with your Tiptap editor

If a mention has a hover card when you're reading, you probably want the same one when you're editing. You can write it once and mount it both ways.

|                   | `addNodeView`                                   | `staticComponent`                     |
| ----------------- | ----------------------------------------------- | ------------------------------------- |
| Used by           | The Tiptap editor                               | This package                          |
| Needs an editor   | Yes                                             | No                                    |
| Works in SSR      | No                                              | Yes                                   |
| Component gets    | `editor`, `node`, `getPos`, `updateAttributes`… | `node` or `mark`, `attrs`, `children` |
| Can edit the node | Yes                                             | No                                    |

Put everything the user sees in a component that only takes `attrs`, like `MentionChip` from the [README](../README.md#using-svelte-components). Then wrap it for the Tiptap editor:

```svelte
<!-- MentionNodeView.svelte -->
<script lang="ts">
	import type { NodeViewProps } from '@tiptap/core';
	import { NodeViewWrapper } from 'svelte-tiptap';
	import MentionChip from './MentionChip.svelte';

	let { node }: NodeViewProps = $props();
</script>

<NodeViewWrapper as="span"><MentionChip attrs={{ id: node.attrs.id }} /></NodeViewWrapper>
```

Add both to your extension:

```ts
export const Mention = MentionBase.extend({
	staticComponent: MentionChip,
	addNodeView: () => SvelteNodeViewRenderer(MentionNodeView)
});
```

Anything that only makes sense while editing, like a delete button or a resize handle, goes in the wrapper. So does `NodeViewWrapper`, because it throws outside a Tiptap editor.

This package can't use your node view directly. `SvelteNodeViewRenderer` hides the component inside a function that only runs in a live Tiptap editor.
