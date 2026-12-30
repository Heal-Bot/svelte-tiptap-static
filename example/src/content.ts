import { doc, mention, p, text } from '../../tests/fixtures/builders.ts';

const bold = { type: 'bold' };
const code = { type: 'code' };
const link = { type: 'link', attrs: { href: 'https://tiptap.dev' } };
const item = (...content: Parameters<typeof p>) => ({ type: 'listItem', content: [p(...content)] });

const landscape = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#f4c89a"/><circle cx="450" cy="150" r="46" fill="#fff1d6"/><path d="M0 250 150 130l110 95 90-70 290 150v55H0z" fill="#b5654a"/><path d="M0 300 210 205l170 100 130-60 130 70v45H0z" fill="#5b3a4a"/></svg>`;

export const pullRequest = {
	type: 'pullRequest',
	attrs: { title: 'Drop the read-only editors', number: 128 }
};
export const image = {
	type: 'image',
	attrs: {
		src: `data:image/svg+xml,${encodeURIComponent(landscape)}`,
		alt: 'Hills at sunset'
	}
};

export const draft = doc(
	{ type: 'heading', attrs: { level: 2 }, content: [text('Release notes')] },
	p(
		text('Thanks to '),
		mention('ada'),
		text(' and '),
		mention('grace'),
		text(', comments no longer load '),
		text('an editor each', bold),
		text('.')
	),
	pullRequest,
	{
		type: 'bulletList',
		content: [
			item(text('Text, lists and '), text('links', link), text(' are plain HTML')),
			item(text('Mentions, PRs and images are Svelte components'))
		]
	},
	image,
	{
		type: 'codeBlock',
		attrs: { language: 'ts' },
		content: [text('createStaticRenderer({ extensions });')]
	}
);

export const line = doc(
	p(
		mention('alan'),
		text(' fixed '),
		text('the scroll hitch', bold),
		text(' in '),
		text('Feed.svelte', code)
	)
);
