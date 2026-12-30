# Keeping Svelte out of your schema

Once an extension imports a Svelte component, everything that imports the extension needs Svelte too. That hurts when your API wants to validate a document, or a React app needs to show the same content.

This came up constantly at Reintersect, and it sucked. Split it early.

## The base extension

No framework imports here:

```ts
// content/callout.ts
import { Node } from '@tiptap/core';

export const Callout = Node.create({
	name: 'callout',
	group: 'block',
	content: 'block+',
	addAttributes: () => ({ tone: { default: 'info' } }),
	parseHTML: () => [{ tag: 'aside' }],
	renderHTML: ({ HTMLAttributes }) => ['aside', HTMLAttributes, 0]
});
```

Give it a real `renderHTML` even if every app replaces it. Emails and exports still need it.

## One shared list

If every app keeps its own list, they'll drift, and one day your server rejects something your Tiptap editor just saved. Keep one list and let each app swap in its own version:

```ts
// content/extensions.ts
import StarterKit from '@tiptap/starter-kit';
import { Callout } from './callout';

export const createExtensions = ({ callout = Callout } = {}) => [StarterKit, callout];
```

## Svelte

```ts
// svelte/extensions.ts
import { SvelteNodeViewRenderer } from 'svelte-tiptap';
import { createStaticRenderer } from 'svelte-tiptap-static';
import { Callout } from '../content/callout';
import { createExtensions } from '../content/extensions';
import CalloutCard from './CalloutCard.svelte';
import CalloutNodeView from './CalloutNodeView.svelte';

export const extensions = createExtensions({
	callout: Callout.extend({
		staticComponent: CalloutCard,
		addNodeView: () => SvelteNodeViewRenderer(CalloutNodeView)
	})
});

export const renderer = createStaticRenderer({ extensions });
```

## React

```tsx
// react/extensions.ts
import { ReactNodeViewRenderer } from '@tiptap/react';
import { Callout } from '../content/callout';
import { createExtensions } from '../content/extensions';
import { CalloutNodeView } from './CalloutNodeView';

export const extensions = createExtensions({
	callout: Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutNodeView) })
});
```

## Node

The base list is enough to check a document before you save it:

```ts
// server/validate.ts
import { getSchema, type JSONContent } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { createExtensions } from '../content/extensions';

const schema = getSchema(createExtensions());

/** Throws if the document has unknown nodes or puts them where they aren't allowed. */
export function assertValid(content: JSONContent) {
	Node.fromJSON(schema, content).check();
}
```

## What goes where

Attributes, `content`, `group` and `marks` belong in the base. Change them in one app and its schema stops matching the others. Components, node views, shortcuts and paste handling belong in the apps.
