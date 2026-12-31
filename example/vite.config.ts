import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { shared } from '../vite.shared.ts';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
	...shared,
	root: path('.'),
	// Relative, so the built page works from any folder on a site.
	base: './',
	plugins: [...shared.plugins, tailwindcss()],
	resolve: { alias: { '@': path('./src') } },
	build: { rolldownOptions: { input: [path('./index.html'), path('./bench.html')] } },
	server: { open: false }
});
