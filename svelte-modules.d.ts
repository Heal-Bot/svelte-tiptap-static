// Lets plain `tsc` accept .svelte imports. svelte-check uses each component's real types.
declare module '*.svelte' {
	import type { Component } from 'svelte';

	// biome-ignore lint/suspicious/noExplicitAny: props are checked by svelte-check
	const component: Component<any>;
	export default component;
}
