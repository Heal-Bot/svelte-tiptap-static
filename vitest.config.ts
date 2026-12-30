import { defineConfig } from 'vitest/config';
import { shared } from './vite.shared.ts';

export default defineConfig({
	...shared,
	test: {
		environment: 'node',
		// The cache keeps resolved imports, which would let one Tiptap version leak into the other's run.
		fsModuleCache: false,
		testTimeout: 30_000,
		hookTimeout: 60_000,
		server: { deps: { inline: [/@tiptap\//] } },
		projects: [
			{ extends: true, test: { name: 'unit', include: ['tests/unit/*.test.ts'] } },
			{
				extends: true,
				test: {
					name: 'browser',
					include: ['tests/browser/*.test.ts'],
					globalSetup: 'tests/browser/harness/server.ts'
				}
			}
		]
	}
});
