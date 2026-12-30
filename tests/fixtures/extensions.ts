import { Node } from '@tiptap/core';
import Blockquote from '@tiptap/extension-blockquote';
import Link from '@tiptap/extension-link';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Paragraph from '@tiptap/extension-paragraph';
import StarterKit from '@tiptap/starter-kit';
import Fold from './components/Fold.svelte';
import LinkCard from './components/LinkCard.svelte';
import MentionChip from './components/MentionChip.svelte';
import PlainMention from './components/PlainMention.svelte';

export const Mention = Node.create({
	name: 'mention',
	group: 'inline',
	inline: true,
	atom: true,
	addAttributes() {
		return { id: { default: null } };
	},
	renderHTML({ node, HTMLAttributes }) {
		return ['span', { ...HTMLAttributes, class: 'mention' }, `@${node.attrs.id}`];
	}
});

export const ChipMention = Mention.extend({ staticComponent: MentionChip });
/** Has the extension's own markup, so any difference in output comes from this package. */
export const SameMarkupMention = Mention.extend({ staticComponent: PlainMention });

/** Attributes Svelte or the browser could treat specially. */
const specialAttributes = {
	checked: true,
	disabled: false,
	open: true,
	hidden: false,
	inert: false,
	contenteditable: false,
	draggable: true,
	spellcheck: false,
	translate: false,
	'aria-hidden': false,
	'data-on': true,
	'data-off': false,
	'data-empty': '',
	'data-zero': 0,
	'data-null': null,
	'data-undefined': undefined
};

const Flags = Node.create({
	name: 'flags',
	group: 'block',
	content: 'inline*',
	renderHTML: () => ['section', specialAttributes, 0]
});

/** Mixes SVG and HTML, with room for components in the HTML part. */
const diagram = (name: string, svg: string, html: string) =>
	Node.create({
		name,
		group: 'block',
		content: 'inline*',
		renderHTML: () => [
			`${svg}svg`,
			{ viewBox: '0 0 10 10' },
			['g', ['g', ['circle', { r: '5' }]], ['foreignObject', [`${html}div`, 0]]]
		]
	});

/** The Tiptap editor needs the namespaces spelled out. We also accept a plain `svg`. */
const Diagram = diagram('diagram', 'http://www.w3.org/2000/svg ', 'http://www.w3.org/1999/xhtml ');
const PlainDiagram = diagram('plainDiagram', '', '');

/** A title is one line, so its paragraph becomes a span inside the heading. */
const TitleText = Paragraph.extend({ renderHTML: () => ['span', 0] });

const titleKit = StarterKit.configure({
	paragraph: false,
	heading: false,
	blockquote: false,
	codeBlock: false,
	bulletList: false,
	orderedList: false,
	listItem: false,
	horizontalRule: false
});

export const titleExtensions = [titleKit, TitleText, Mention];
export const bodyExtensions = [StarterKit, Mention];
export const interactiveExtensions = [
	StarterKit.configure({ blockquote: false, link: false }),
	Blockquote.extend({ staticComponent: Fold }),
	Link.extend({ staticComponent: LinkCard }),
	ChipMention
];

const editorKit = [
	StarterKit.configure({
		trailingNode: false,
		paragraph: {
			HTMLAttributes: { class: 'lead', spellcheck: false, 'data-on': true, 'data-off': false }
		}
	}),
	TaskList,
	TaskItem,
	Flags,
	Diagram,
	PlainDiagram
];

/** Every kind of attribute, for comparing against the editor. */
export const editorExtensions = [...editorKit, Mention];
export const editorWithChips = [...editorKit, ChipMention];
export const editorWithSameMarkup = [...editorKit, SameMarkupMention];
