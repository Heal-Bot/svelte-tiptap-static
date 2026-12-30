import { Node } from '@tiptap/core';
import Paragraph from '@tiptap/extension-paragraph';
import StarterKit from '@tiptap/starter-kit';
import { mount, unmount } from 'svelte';
import { createStaticRenderer } from '../../src/lib/index.ts';
import { Mention } from '../../tests/fixtures/extensions.ts';
import Lightbox from './components/Lightbox.svelte';
import MentionCard from './components/MentionCard.svelte';
import MentionName from './components/MentionName.svelte';
import PullRequest from './components/PullRequest.svelte';

const PullRequestNode = Node.create({
	name: 'pullRequest',
	group: 'block',
	atom: true,
	addAttributes: () => ({ title: {}, number: {} }),
	renderHTML: ({ node }) => ['div', `Pull request: ${node.attrs.title}`],
	/** The same component inside the Tiptap editor. The static renderer never calls this. */
	addNodeView:
		() =>
		({ node }) => {
			const dom = document.createElement('div');
			const mounted = mount(PullRequest, {
				target: dom,
				props: { attrs: { title: node.attrs.title, number: node.attrs.number } }
			});
			return {
				dom,
				// Leaves clicks on the buttons to the component, so they don't select the node.
				stopEvent: ({ target }) => target instanceof Element && target.closest('button') !== null,
				ignoreMutation: () => true,
				destroy: () => void unmount(mounted)
			};
		}
});

const ImageNode = Node.create({
	name: 'image',
	group: 'block',
	atom: true,
	addAttributes: () => ({ src: {}, alt: {} }),
	renderHTML: ({ HTMLAttributes }) => ['img', HTMLAttributes]
});

/** The Tiptap editor ignores `staticComponent`, so it and the static renderer can share this list. */
export const extensions = [
	StarterKit.configure({ link: { openOnClick: false }, trailingNode: false }),
	Mention.extend({ staticComponent: MentionCard }),
	PullRequestNode.extend({ staticComponent: PullRequest }),
	ImageNode.extend({ staticComponent: Lightbox })
];

const oneLine = StarterKit.configure({
	paragraph: false,
	heading: false,
	blockquote: false,
	codeBlock: false,
	bulletList: false,
	orderedList: false,
	listItem: false,
	horizontalRule: false
});
/** A heading can't hold a paragraph, so the paragraph becomes a span. */
const Line = Paragraph.extend({ renderHTML: () => ['span', 0] });

// The same mention three ways: a hover card, plain HTML, and an avatar with the full name.
export const post = createStaticRenderer({ extensions, class: 'prose' });
export const title = createStaticRenderer({
	extensions: [oneLine, Line, Mention],
	as: 'h3',
	class: 'title'
});
export const preview = createStaticRenderer({
	extensions: [oneLine, Line, Mention.extend({ staticComponent: MentionName })],
	as: 'p',
	class: 'preview'
});
