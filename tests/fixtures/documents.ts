import type { JSONContent } from '@tiptap/core';
import { doc, mention, p, text } from './builders.ts';

const item = (...content: JSONContent[]): JSONContent => ({ type: 'listItem', content });

const bold = { type: 'bold' };
const italic = { type: 'italic' };
const link = (href: string, rest = {}) => ({ type: 'link', attrs: { href, ...rest } });

/** Tiptap's saved HTML leaves empty lines empty. Ours has the `<br>` that the live editor shows. */
export const withEmptyLines = (html: string, br: string) =>
	html.replace(/(<(p|code)(?: [^>]*)?>)(?=<\/\2>)/g, `$1${br}`);

/** One entry per StarterKit node and mark, plus the shapes most likely to differ. */
export const starterKitDocuments: Record<string, JSONContent> = {
	paragraphs: doc(p(text('One')), p(), p(text('Two'))),
	headings: doc(
		...[1, 2, 3, 4, 5, 6].map((level) => ({
			type: 'heading',
			attrs: { level },
			content: [text(`Level ${level}`)]
		}))
	),
	blockquote: doc({ type: 'blockquote', content: [p(text('Quoted')), p(text('twice', bold))] }),
	bulletList: doc({
		type: 'bulletList',
		content: [
			item(p(text('a'))),
			item(p(text('b')), { type: 'bulletList', content: [item(p(text('nested')))] })
		]
	}),
	orderedList: doc(
		{ type: 'orderedList', content: [item(p(text('one')))] },
		{ type: 'orderedList', attrs: { start: 4, type: 'a' }, content: [item(p(text('four')))] }
	),
	codeBlock: doc(
		{ type: 'codeBlock', content: [text('const a = 1 < 2 && "x";\n\treturn a;')] },
		{ type: 'codeBlock', attrs: { language: 'ts' }, content: [text('let b: string')] },
		{ type: 'codeBlock' }
	),
	breaksAndRules: doc(p(text('a'), { type: 'hardBreak' }, text('b')), { type: 'horizontalRule' }),
	marks: doc(
		p(
			...['bold', 'italic', 'strike', 'code', 'underline'].map((type) => text(type, { type })),
			text(' plain '),
			text('bold and italic', bold, italic)
		)
	),
	links: doc(
		p(
			text('site', link('https://example.com/?a=1&b=2')),
			text('titled', link('https://example.com', { title: 'A "title"', class: 'x' }), bold),
			text('blocked', link('javascript:alert(1)'))
		)
	),
	escaping: doc(p(text('<script>alert("1")</script> & \'quotes\''), text('é 🎉  two  spaces')))
};

const task = (checked: boolean, ...content: Parameters<typeof p>) => ({
	type: 'taskItem',
	attrs: { checked },
	content: [p(...content)]
});

export const tasks = doc({
	type: 'taskList',
	content: [task(true, text('Done')), task(false, text('Open'))]
});

export const tasksWithMention = doc({
	type: 'taskList',
	content: [
		task(true, text('Ask '), mention('ada')),
		task(false, text('Tell '), mention('alan')),
		task(false, text('Plain'))
	]
});

export const flags = doc({ type: 'flags', content: [text('For '), mention('grace')] });

export const diagram = (type: 'diagram' | 'plainDiagram') =>
	doc({ type, content: [text('For '), mention('grace')] });

/** Repeated spaces, line breaks and nesting, with and without components. */
export const spacing = {
	spaces: doc(p(text('two  spaces,   three ')), p(text('  after '), mention('ada'), text('  end'))),
	newline: doc(p(text('line\nbreak '), mention('ada'), text('\n\ntail'))),
	nested: doc(
		{ type: 'blockquote', content: [p(mention('ada')), p(text('quoted'))] },
		{
			type: 'bulletList',
			content: [item(p(mention('alan')), p(text('second'))), item(p(text('plain')))]
		},
		p(mention('grace'), mention('edsger'))
	),
	emptyLines: doc(
		p(text('above')),
		p(),
		p(),
		p(text('ends in a break'), { type: 'hardBreak' }),
		p(mention('ada'), { type: 'hardBreak' }),
		p(text('ends in a newline\n', bold)),
		{ type: 'heading', attrs: { level: 2 } },
		{ type: 'bulletList', content: [item(p()), item(p(text('below')))] },
		{ type: 'codeBlock' },
		{ type: 'codeBlock', content: [text('a\n')] }
	)
};

/** Valid on both the title and the body surface. */
export const greeting = doc(
	p(text('Hello '), mention('ada'), text(' & welcome', { type: 'bold' }))
);

/** Nothing here is mapped to a component on any surface. */
export const plain = doc(p(text('All '), text('static', { type: 'bold' })));

/** Components at the top level, inside static elements and inside each other. */
export const rich = doc(
	{ type: 'heading', attrs: { level: 2 }, content: [text('Static heading')] },
	p(text('Before '), mention('grace'), text(' after '), mention('alan')),
	{ type: 'blockquote', content: [p(text('Folded '), mention('edsger')), p(text('tail'))] },
	{
		type: 'bulletList',
		content: [
			item(p(text('plain item'))),
			item(p(text('see '), text('the link', link('https://example.com'))))
		]
	},
	{ type: 'codeBlock', attrs: { language: 'ts' }, content: [text('a < b\n\n  c')] },
	p(text('Last'))
);

/** Marks that run across several nodes. The editor draws each run as one element. */
export const markRuns = {
	boldInLink: doc(
		p(
			text('one ', link('https://a.b')),
			text('two', link('https://a.b'), bold),
			text(' three', link('https://a.b'))
		)
	),
	overlapping: doc(
		p(text('a', bold), text('b', bold, italic), text('c', italic), text('d'), text('e', italic))
	),
	hardBreak: doc(p(text('a', bold), { type: 'hardBreak', marks: [bold] }, text('b', bold))),
	unmarkedHardBreak: doc(p(text('a', bold), { type: 'hardBreak' }, text('b', bold))),
	differentLinks: doc(
		p(text('a', link('https://a.b')), text('b', link('https://c.d')), text('c', bold))
	),
	separateParagraphs: doc(p(text('a', bold)), p(text('b', bold)))
};
