import { flushSync, hydrate } from 'svelte';
import App from './App.svelte';
import * as editor from './scenarios/editor.ts';

function hydrateApp() {
	const target = document.getElementById('app');
	if (!target) throw new Error('Missing #app');
	hydrate(App, { target });
	flushSync();
}

/** What the browser tests call through `page.evaluate`. */
const api = { ...editor, hydrateApp };

declare global {
	interface Window {
		fixture: typeof api;
		serverNodes: Element[];
	}
}

window.fixture = api;
