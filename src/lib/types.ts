import type { Extensions, JSONContent } from '@tiptap/core';
import type { Mark, Node } from '@tiptap/pm/model';
import type { Component, Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

// Tiptap types node and mark attributes as `any`. Keeping that here lets a component
// declare the attributes it expects, for example `{ attrs: { id: string } }`.
// biome-ignore lint/suspicious/noExplicitAny: matches Tiptap's own attribute type
type Attrs = any;

export interface NodeComponentProps<A = Attrs> {
	/** The raw node. Use `attrs` for links, because `node.attrs.href` is not checked. */
	node: Node;
	/** `href` is empty if the extension's `renderHTML` blocks it. */
	attrs: A;
	children: Snippet;
}

export interface MarkComponentProps<A = Attrs> {
	/** The raw mark. Use `attrs` for links, because `mark.attrs.href` is not checked. */
	mark: Mark;
	/** `href` is empty if the extension's `renderHTML` blocks it. */
	attrs: A;
	children: Snippet;
}

export type NodeComponent = Component<NodeComponentProps, object, string>;
export type MarkComponent = Component<MarkComponentProps, object, string>;

declare module '@tiptap/core' {
	interface NodeConfig<Options, Storage> {
		/** Rendered by `svelte-tiptap-static` in place of `renderHTML`. The Tiptap editor ignores it. */
		staticComponent?: NodeComponent | undefined;
	}
	interface MarkConfig<Options, Storage> {
		/** Rendered by `svelte-tiptap-static` in place of `renderHTML`. The Tiptap editor ignores it. */
		staticComponent?: MarkComponent | undefined;
	}
}

interface ElementProps {
	tag: string;
	attributes: Record<string, string>;
	xmlns: string | undefined;
}

export type ComponentPart =
	| { kind: 'element'; props: ElementProps; children: Part[] }
	| {
			kind: 'node';
			component: NodeComponent;
			props: Omit<NodeComponentProps, 'children'>;
			children: Part[];
	  }
	| {
			kind: 'mark';
			component: MarkComponent;
			props: Omit<MarkComponentProps, 'children'>;
			children: Part[];
	  };

/** A run of finished HTML, or something Svelte has to mount. */
export type Part = string | ComponentPart;

export interface StaticRendererOptions {
	/** A document that uses anything else throws. */
	extensions: Extensions;
	/** Wrapper element. Defaults to `div`. */
	as?: string;
	/** Class for every wrapper this renderer produces. */
	class?: string;
}

export interface StaticRenderer {
	readonly as: string;
	readonly class: string | undefined;
	/** `null` and `undefined` give no parts. */
	render(content: JSONContent | null | undefined): Part[];
}

export interface TiptapContentProps
	extends Omit<HTMLAttributes<HTMLElement>, 'content' | 'children'> {
	renderer: StaticRenderer;
	/** `null` and `undefined` render an empty wrapper. */
	content: JSONContent | null | undefined;
	/** Overrides the renderer's wrapper element. */
	as?: string;
}
