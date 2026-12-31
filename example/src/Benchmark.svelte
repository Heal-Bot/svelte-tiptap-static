<script lang="ts">
import PlayIcon from '@lucide/svelte/icons/play';
import { tick } from 'svelte';
import { Button } from '@/components/ui/button/index.js';
import * as Tabs from '@/components/ui/tabs/index.js';
import { type Content, type ScenarioName, scenarioNames } from '../../bench/fixtures.ts';
import { baseline } from '../../bench/modes.ts';
import recorded from '../../bench/results.json';
import type { Row } from '../../bench/stats.ts';
import type {} from './bench.ts';

const labels: Record<string, string> = {
	'read-only editor': 'Read-only Tiptap editor',
	'Tiptap renderToHTMLString': 'Tiptap renderToHTMLString',
	'Tiptap HTML, set up once': 'Tiptap renderToHTMLString, optimized',
	'pregenerated HTML': 'Pregenerated HTML'
};

/** Says which way the difference goes, since a bare "3.1x" could mean either. */
function compared(ratio: number): string {
	if (ratio >= 1.05) return `${ratio.toFixed(ratio >= 10 ? 0 : 1)}x slower`;
	if (ratio <= 0.95) return `${(1 / ratio).toFixed(1)}x faster`;
	return 'about the same';
}

let frame = $state<HTMLIFrameElement>();
let bench = $state.raw<Window>();
let content = $state<Content>('interactive');
let measured = $state.raw<Row[]>([]);
/** The scenario being measured right now. */
let current = $state<ScenarioName>();

const groups = $derived(
	scenarioNames.map((scenario) => {
		const matches = (row: Row) => row.content === content && row.scenario === scenario;
		const fresh = measured.filter(matches);
		const rows = fresh.length > 0 ? fresh : recorded.rows.filter(matches);
		return {
			scenario,
			waiting: current !== undefined && fresh.length === 0,
			slowest: Math.max(...rows.map((row) => row.median)),
			rows: rows.toSorted((a, b) => b.median - a.median)
		};
	})
);
const isMeasured = $derived(measured.some((row) => row.content === content));

async function run() {
	if (!bench) return;
	measured = measured.filter((row) => row.content !== content);
	try {
		for (const scenario of scenarioNames) {
			current = scenario;
			await tick();
			const rows = await bench.compare({
				content,
				scenario,
				target: bench.document.body,
				rounds: 15,
				warmup: 5
			});
			measured = [...measured, ...rows];
		}
	} finally {
		current = undefined;
	}
}
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<Tabs.Root bind:value={content}>
		<Tabs.List>
			<Tabs.Trigger value="interactive" disabled={current !== undefined}
				>With components</Tabs.Trigger
			>
			<Tabs.Trigger value="static" disabled={current !== undefined}>Plain text</Tabs.Trigger>
		</Tabs.List>
	</Tabs.Root>
	<Button onclick={run} disabled={!bench || current !== undefined}>
		<PlayIcon data-icon="inline-start" />
		{current ? 'Measuring…' : 'Run them in this browser'}
	</Button>
</div>

<div class="mt-8 grid gap-8" aria-busy={current !== undefined}>
	{#each groups as { scenario, waiting, slowest, rows } (scenario)}
		<section class={['transition-opacity', { 'opacity-35': waiting }]}>
			<h3 class="mb-3 font-medium">{scenario}</h3>
			<ul class="grid gap-2">
				{#each rows as { mode, median, ratio } (mode)}
					<li
						class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 text-sm sm:grid-cols-[17rem_minmax(0,1fr)_12.5rem]"
					>
						<span class={mode === baseline ? 'font-medium' : 'text-muted-foreground'}>
							{labels[mode] ?? mode}
						</span>
						<span class="max-sm:col-span-2 max-sm:row-start-2">
							<span
								class={[
									'block h-2.5 rounded-r-sm transition-[width] duration-500 motion-reduce:transition-none',
									mode === baseline ? 'bg-svelte' : 'bg-foreground/20'
								]}
								style:width="{(median / slowest) * 100}%"
							></span>
						</span>
						<span class="flex justify-end gap-3 font-mono whitespace-nowrap tabular-nums">
							{#if mode !== baseline}
								<span class="font-sans text-muted-foreground">{compared(ratio)}</span>
							{/if}
							{median.toFixed(1)} ms
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<p class="mt-8 max-w-prose text-sm text-pretty text-muted-foreground">
	Lower is better. Scrolling swaps in one post or message at a time, and the browser lays out the
	page after each one.
	<span aria-live="polite">
		{#if !isMeasured}
			Recorded on an {recorded.cpu}.
		{:else if import.meta.env.DEV}
			Measured in this browser with a development build.
		{:else}
			Measured in this browser just now.
		{/if}
	</span>
</p>

<!-- A page of its own, like `pnpm bench` uses, so this page's styles don't slow the results. -->
<div class="h-0 overflow-hidden" aria-hidden="true" inert>
	<iframe
		class="h-[720px] w-[1280px] max-w-none"
		src="./bench.html"
		title="Benchmark"
		bind:this={frame}
		onload={() => (bench = frame?.contentWindow ?? undefined)}
	></iframe>
</div>
