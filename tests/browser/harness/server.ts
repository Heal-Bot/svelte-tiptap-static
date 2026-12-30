import { fileURLToPath } from 'node:url';
import type { Component } from 'svelte';
import { createServer } from 'vite';
import type { TestProject } from 'vitest/node';
import { shared } from '../../../vite.shared.ts';

const root = fileURLToPath(new URL('../../..', import.meta.url));

declare module 'vitest' {
	interface ProvidedContext {
		fixtureUrl: string;
	}
}

/**
 * Serves the fixture app to every browser test, in dev mode so Svelte reports hydration problems.
 * `/` is the server-rendered app. `/render/<document>` is one document from the dev server's own
 * modules, because Vitest's lack the hot-reload markers the client expects.
 */
export default async function setup(project: TestProject) {
	const server = await createServer({
		...shared,
		root,
		configFile: false,
		appType: 'custom',
		logLevel: 'error',
		server: { port: 0, host: '127.0.0.1' },
		optimizeDeps: { entries: ['tests/browser/harness/client.ts'] }
	});
	const load = <Module>(path: string) => server.ssrLoadModule(path) as Promise<Module>;
	const loadRender = () => load<typeof import('svelte/server')>('svelte/server');

	async function renderApp(): Promise<string> {
		const [{ default: App }, { render }] = await Promise.all([
			load<{ default: Component }>('/tests/browser/harness/App.svelte'),
			loadRender()
		]);
		const { head, body } = await render(App);
		return server.transformIndexHtml(
			'/',
			`<!doctype html><html lang="en"><head><link rel="icon" href="data:,">${head}</head><body><div id="app">${body}</div><script type="module" src="/tests/browser/harness/client.ts"></script></body></html>`
		);
	}

	async function renderDocument(name: 'flags' | 'tasksWithMention'): Promise<string> {
		const [{ TiptapContent }, documents, { asElements }, { render }] = await Promise.all([
			load<typeof import('../../../src/lib/index.ts')>('/src/lib/index.ts'),
			load<typeof import('../../fixtures/documents.ts')>('/tests/fixtures/documents.ts'),
			load<typeof import('../../fixtures/renderers.ts')>('/tests/fixtures/renderers.ts'),
			loadRender()
		]);
		return render(TiptapContent, { props: { renderer: asElements, content: documents[name] } })
			.body;
	}

	server.middlewares.use(async (request, response, next) => {
		const name = request.url?.replace('/render/', '');
		try {
			if (request.url === '/') {
				response.setHeader('content-type', 'text/html').end(await renderApp());
			} else if (name === 'flags' || name === 'tasksWithMention') {
				response.setHeader('content-type', 'text/html').end(await renderDocument(name));
			} else next();
		} catch (error) {
			next(error);
		}
	});

	await server.listen();
	const url = server.resolvedUrls?.local[0];
	if (!url) throw new Error('The fixture server has no local URL.');
	project.provide('fixtureUrl', url);
	return () => server.close();
}
