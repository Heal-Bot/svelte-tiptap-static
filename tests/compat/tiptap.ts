import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

export const isCompat = process.env.TIPTAP_COMPAT === '1';

const importer = fileURLToPath(new URL('./package.json', import.meta.url));

/** With TIPTAP_COMPAT=1, every @tiptap import resolves to the versions pinned in this folder. */
export function tiptapCompat(): Plugin {
	return {
		name: 'tiptap-compat',
		enforce: 'pre',
		resolveId(source, from) {
			if (!isCompat || !source.startsWith('@tiptap/') || from?.includes('/compat/')) return null;
			return this.resolve(source, importer, { skipSelf: true });
		}
	};
}
