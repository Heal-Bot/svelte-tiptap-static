import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const work = await mkdtemp(join(tmpdir(), 'check-package-'));
const app = join(work, 'app');

const run = (cwd: string, command: string, ...args: string[]): string =>
	execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) throw new Error(message);
}

const installed = async (name: string): Promise<string> =>
	JSON.parse(await readFile(join(root, 'node_modules', name, 'package.json'), 'utf8')).version;

const files: Record<string, string> = {
	'vite.config.js': `import { svelte } from '@sveltejs/vite-plugin-svelte';
export default { plugins: [svelte()], logLevel: 'error' };`,
	'tsconfig.json': JSON.stringify({
		compilerOptions: {
			module: 'ESNext',
			moduleResolution: 'bundler',
			target: 'ES2022',
			strict: true,
			noEmit: true,
			skipLibCheck: true,
			types: []
		},
		files: ['consumer.ts']
	}),
	'consumer.ts': `import { createStaticRenderer, TiptapContent, type TiptapContentProps } from '${manifest.name}';
import { Node } from '@tiptap/core';
import type { Component, ComponentProps } from 'svelte';
declare const Chip: Component<{ attrs: { id: string } }>;
Node.create({ name: 'mention', staticComponent: Chip }).extend({ staticComponent: Chip });
// @ts-expect-error a component is not a string
Node.create({ name: 'mention', staticComponent: 'Chip' });
const renderer = createStaticRenderer({ extensions: [], as: 'h1' });
const props: ComponentProps<typeof TiptapContent> = { renderer, content: { type: 'doc' } } satisfies TiptapContentProps;
// @ts-expect-error a renderer is required
const missing: ComponentProps<typeof TiptapContent> = { content: { type: 'doc' } };
export { missing, props };`,
	'index.html': '<div id="app"></div><script type="module" src="/client.js"></script>',
	'client.js': `import { hydrate } from 'svelte';
import App from './App.svelte';
window.start = () => hydrate(App, { target: document.getElementById('app') });`,
	'server.js': `import { render } from 'svelte/server';
import App from './App.svelte';
export const html = render(App).body;`,
	'Mention.svelte': `<script>let { attrs } = $props(); let clicks = $state(0);</script>
<button onclick={() => (clicks += 1)}>@{attrs.id} {clicks}</button>`,
	'App.svelte': `<script>
import { Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { createStaticRenderer, TiptapContent } from '${manifest.name}';
import MentionView from './Mention.svelte';
const Mention = Node.create({ name: 'mention', group: 'inline', inline: true, addAttributes: () => ({ id: {} }), staticComponent: MentionView });
const renderer = createStaticRenderer({ extensions: [StarterKit, Mention] });
const content = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi ' }, { type: 'mention', attrs: { id: 'ada' } }] }] };
</script>
<TiptapContent {renderer} {content} />`
};

try {
	run(root, 'pnpm', 'pack', '--pack-destination', work);
	const tarball = join(work, `${manifest.name}-${manifest.version}.tgz`);
	console.log(run(root, 'pnpm', 'exec', 'publint', 'run', tarball, '--strict'));
	// Only bundlers can follow the .svelte import in index.d.ts, so attw reports it for plain Node
	// resolution. The consumer type check below covers what this rule would have caught.
	const attwOptions = ['--profile', 'esm-only', '--ignore-rules', 'internal-resolution-error'];
	console.log(run(root, 'pnpm', 'exec', 'attw', tarball, ...attwOptions));

	await mkdir(app);
	const names = [
		'svelte',
		'vite',
		'@sveltejs/vite-plugin-svelte',
		'@tiptap/core',
		'@tiptap/pm',
		'typescript'
	];
	const versions = await Promise.all(
		[...names, '@tiptap/starter-kit'].map(async (name) => [name, await installed(name)] as const)
	);
	const dependencies = { ...Object.fromEntries(versions), [manifest.name]: `file:${tarball}` };
	files['package.json'] = JSON.stringify({
		name: 'app',
		private: true,
		type: 'module',
		dependencies
	});
	await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(app, name), text)));
	run(
		app,
		'pnpm',
		'install',
		'--ignore-workspace',
		'--prefer-offline',
		'--strict-peer-dependencies'
	);

	const packages = await readdir(join(app, 'node_modules/.pnpm'));
	assert(
		!packages.some((name) => /^(react|@tiptap\+static-renderer)@/.test(name)),
		'The package pulls in React or @tiptap/static-renderer.'
	);

	run(app, 'pnpm', 'exec', 'tsc');
	run(app, 'pnpm', 'exec', 'vite', 'build', '--outDir', 'client');
	run(app, 'pnpm', 'exec', 'vite', 'build', '--ssr', 'server.js', '--outDir', 'server');
	const html = run(
		app,
		'node',
		'-e',
		"import('./server/server.js').then((m) => console.log(m.html))"
	);
	assert(html.includes('<p>Hi') || html.includes('Hi '), `Unexpected server HTML: ${html}`);

	const assets = await readdir(join(app, 'client/assets'));
	const script = assets.find((name) => name.endsWith('.js'));
	assert(script, 'The client build has no script.');
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		const problems: string[] = [];
		page.on('console', (message) => problems.push(message.text()));
		page.on('pageerror', (error) => problems.push(error.message));
		await page.setContent(`<div id="app">${html.trim()}</div>`);
		await page.addScriptTag({ path: join(app, 'client/assets', script), type: 'module' });
		await page.waitForFunction(() => 'start' in window);
		await page.evaluate('start()');
		await page.locator('button').click();
		const text = await page.locator('#app').textContent();
		assert(text === 'Hi @ada 1', `Unexpected text after a click: ${text}`);
		assert(problems.length === 0, `The production build logged: ${problems.join(', ')}`);
	} finally {
		await browser.close();
	}
	console.log('The packed tarball installs, builds, server-renders and hydrates in a new app.');
} finally {
	await rm(work, { recursive: true, force: true });
}
