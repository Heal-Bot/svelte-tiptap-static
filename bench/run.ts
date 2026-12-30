import { writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import { shared } from '../vite.shared.ts';
import type {} from './browser.ts';
import type { ModeName } from './modes.ts';
import { formatRatio, quantile, type Row } from './stats.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const started = performance.now();

/** A Markdown table with one row per mode and one column per scenario, ready for the README. */
function table(rows: Row[]): string {
	const scenarios = [...new Set(rows.map(({ scenario }) => scenario))];
	const modes = [...new Set(rows.map(({ mode }) => mode))];
	const body = modes.map((mode) => {
		const cells = scenarios.map((scenario) => {
			const row = rows.find(
				(candidate) => candidate.mode === mode && candidate.scenario === scenario
			);
			return row ? `${row.median.toFixed(1)} ms (${formatRatio(row.ratio)})` : '';
		});
		return `| ${[mode, ...cells].join(' | ')} |`;
	});
	return [
		`| ${['', ...scenarios].join(' | ')} |`,
		`| --- |${scenarios.map(() => ' ---: |').join('')}`,
		...body
	].join('\n');
}

const common = { ...shared, configFile: false, root: here, logLevel: 'error' } as const;
await build({ ...common, build: { outDir: '.build', emptyOutDir: true } });

const server = await preview({
	...common,
	build: { outDir: '.build' },
	preview: {
		port: 0,
		host: '127.0.0.1',
		// Cross-origin isolation gives performance.now() finer steps than 0.1 ms.
		headers: {
			'Cross-Origin-Opener-Policy': 'same-origin',
			'Cross-Origin-Embedder-Policy': 'require-corp'
		}
	}
});
const browser = await chromium.launch({ args: ['--js-flags=--expose-gc'] });
const rows: Row[] = [];
const extensionRows: (Row & { unusedCount: number })[] = [];
const firstLoads = new Map<ModeName, number[]>();
try {
	const page = await browser.newPage();
	page.on('pageerror', (error) => {
		throw error;
	});
	const url = server.resolvedUrls?.local[0];
	if (!url) throw new Error('The preview server has no local URL.');
	await page.goto(url);
	const cases = await page.evaluate(() => window.bench.cases);
	const extensionCases = await page.evaluate(() => window.bench.extensionCases);
	for (const given of [...cases, ...extensionCases]) {
		const shown = await page.evaluate((options) => window.bench.shown(options), given);
		const [first, ...others] = shown.map(({ text, elements }) => JSON.stringify([text, elements]));
		if (!first || others.some((other) => other !== first)) {
			const counts = shown.map(({ mode, text, elements }) => [mode, text.length, ...elements]);
			throw new Error(`Modes differ for ${JSON.stringify(given)}: ${JSON.stringify(counts)}`);
		}
	}

	const repeat = { rounds: 35, warmup: 7 };
	for (const given of cases) {
		const options = { ...given, ...repeat };
		rows.push(...(await page.evaluate((all) => window.bench.run(all), options)));
	}
	for (const given of extensionCases) {
		const options = { ...given, ...repeat };
		const measured = await page.evaluate((all) => window.bench.run(all), options);
		extensionRows.push(...measured.map((row) => ({ ...row, unusedCount: given.unusedCount })));
	}

	for (const mode of await page.evaluate(() => window.bench.firstLoadModes))
		firstLoads.set(mode, []);
	for (let round = 0; round < 15; round += 1) {
		for (const [mode, times] of firstLoads) {
			const fresh = await browser.newPage();
			await fresh.goto(url);
			times.push(await fresh.evaluate((name) => window.bench.firstLoad(name), mode));
			await fresh.close();
		}
	}
} finally {
	await browser.close();
	await server.close();
}

for (const content of ['interactive', 'static']) {
	console.log(`\n${content} content\n\n${table(rows.filter((row) => row.content === content))}`);
}

for (const unusedCount of new Set(extensionRows.map((row) => row.unusedCount))) {
	const matching = extensionRows.filter((row) => row.unusedCount === unusedCount);
	console.log(`\n${unusedCount} more extensions\n\n${table(matching)}`);
}

const firstLoad = Object.fromEntries(
	[...firstLoads].map(([mode, times]) => [mode, quantile(times, 0.5)])
);
console.log('\nFirst load of 10 posts, setup included\n');
for (const [mode, time] of Object.entries(firstLoad)) console.log(`${mode}: ${time.toFixed(1)} ms`);

const results = {
	date: new Date().toISOString(),
	cpu: cpus()[0]?.model,
	chromium: browser.version(),
	firstLoad,
	rows,
	extensionRows
};
await writeFile(`${here}results.json`, `${JSON.stringify(results, null, '\t')}\n`);
console.log(`\nWrote bench/results.json in ${((performance.now() - started) / 1000).toFixed(0)} s`);
