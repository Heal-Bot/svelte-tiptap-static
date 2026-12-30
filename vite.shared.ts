import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { UserConfig } from 'vite';
import { isCompat, tiptapCompat } from './tests/compat/tiptap.ts';

export const shared = {
	// Prebundled dependencies are cached here, and each Tiptap version needs its own cache.
	cacheDir: `node_modules/.vite-${isCompat ? 'compat' : 'latest'}`,
	plugins: [tiptapCompat(), svelte({ configFile: false })],
	ssr: { noExternal: [/^@tiptap\//] }
} satisfies UserConfig;
