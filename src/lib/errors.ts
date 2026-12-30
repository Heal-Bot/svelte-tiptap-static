export function fail(message: string, cause?: unknown): never {
	throw new Error(`[svelte-tiptap-static] ${message}`, { cause });
}
