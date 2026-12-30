import { type AnyExtension, Node, type NodeViewRenderer } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { type Component, mount, unmount } from 'svelte';
import { Mention as MentionNode } from '../tests/fixtures/extensions.ts';
import Lightbox from './components/Lightbox.svelte';
import Mention from './components/Mention.svelte';
import PullRequest from './components/PullRequest.svelte';

const PullRequestNode = Node.create({
	name: 'pullRequest',
	group: 'block',
	atom: true,
	addAttributes: () => ({ title: {}, status: {} })
});
const ImageNode = Node.create({
	name: 'image',
	group: 'block',
	atom: true,
	addAttributes: () => ({ src: {}, alt: {} })
});

/** Mounts a component in the Tiptap editor, with the least code a node view needs. */
const nodeView =
	// biome-ignore lint/suspicious/noExplicitAny: Tiptap types node attributes as `any`
		(component: Component<{ attrs: any }>, tag: 'span' | 'div') =>
		(): NodeViewRenderer =>
		({ node }) => {
			const dom = document.createElement(tag);
			const mounted = mount(component, { target: dom, props: { attrs: node.attrs } });
			return { dom, destroy: () => void unmount(mounted) };
		};

/** The same three components for this package and for the Tiptap editor. */
export const staticExtensions: AnyExtension[] = [
	StarterKit,
	MentionNode.extend({ staticComponent: Mention }),
	PullRequestNode.extend({ staticComponent: PullRequest }),
	ImageNode.extend({ staticComponent: Lightbox })
];
export const editorExtensions: AnyExtension[] = [
	StarterKit,
	MentionNode.extend({ addNodeView: nodeView(Mention, 'span') }),
	PullRequestNode.extend({ addNodeView: nodeView(PullRequest, 'div') }),
	ImageNode.extend({ addNodeView: nodeView(Lightbox, 'div') })
];
export const plainExtensions: AnyExtension[] = [StarterKit, MentionNode];

/** Simple nodes that no document uses, to show what a longer extension list costs by itself. */
export const unusedExtensions: AnyExtension[] = Array.from({ length: 50 }, (_, index) =>
	Node.create({
		name: `unused${index}`,
		group: 'block',
		atom: true,
		addAttributes: () => ({ id: { default: null }, label: { default: '' } }),
		parseHTML: () => [{ tag: `div[data-unused="${index}"]` }],
		renderHTML: ({ HTMLAttributes }) => ['div', { ...HTMLAttributes, 'data-unused': index }]
	})
);
