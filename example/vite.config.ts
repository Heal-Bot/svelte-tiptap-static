import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { shared } from '../vite.shared.ts';

export default defineConfig({
	...shared,
	root: fileURLToPath(new URL('.', import.meta.url)),
	// Relative, so the built page works from any folder on a site.
	base: './',
	plugins: [...shared.plugins, tailwindcss()],
	resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
	server: { open: false }
});
