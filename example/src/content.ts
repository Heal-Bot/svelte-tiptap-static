import { doc, mention, p, text } from '../../tests/fixtures/builders.ts';

const bold = { type: 'bold' };
const code = { type: 'code' };
const link = { type: 'link', attrs: { href: 'https://tiptap.dev' } };
const item = (...content: Parameters<typeof p>) => ({ type: 'listItem', content: [p(...content)] });

// Each layer stops behind the next one, or the lighter ones show around the rounded corners.
const landscape = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 224"><defs><linearGradient id="sky" gradientUnits="userSpaceOnUse" x2="0" y2="224"><stop stop-color="#1b2a4e"/><stop offset=".55" stop-color="#5f7fb8"/><stop offset="1" stop-color="#d5dfee"/></linearGradient></defs><rect width="640" height="168" fill="url(#sky)"/><circle cx="462" cy="60" r="22" fill="#f4f7fc"/><g transform="scale(1 .7)"><path d="M0 214 118 128l74 52 104-96 128 112 86-54 130 86v52H0z" fill="#6d86b3"/><path d="M0 262 96 198l98 58 132-92 120 88 92-46 102 62v38H0z" fill="#3d5484"/><path d="M0 298 140 244l150 46 146-44 204 58v16H0z" fill="#1c2b4d"/></g></svg>`;

export const pullRequest = {
	type: 'pullRequest',
	attrs: { title: 'Drop the read-only editors', number: 128 }
};
export const image = {
	type: 'image',
	attrs: {
		src: `data:image/svg+xml,${encodeURIComponent(landscape)}`,
		alt: 'Mountains at dusk'
	}
};

export const draft = doc(
	{ type: 'heading', attrs: { level: 2 }, content: [text('Release notes')] },
	image,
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
			item(text('Mentions, PRs and images are Svelte components')),
			item(text('3x faster without the editor overhead, thanks to '), mention('alan'))
		]
	},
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
