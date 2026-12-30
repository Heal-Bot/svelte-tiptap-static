<script lang="ts">
import { tick } from 'svelte';
import { type Content, type ScenarioName, scenarioNames } from '../../bench/fixtures.ts';
import { baseline, compare } from '../../bench/modes.ts';
import { formatRatio, type Row } from '../../bench/stats.ts';

let stage = $state<HTMLElement>();
let content = $state<Content>('interactive');
let scenario = $state<ScenarioName>('50 messages');
let rows = $state.raw<Row[]>([]);
let running = $state(false);

const slowest = $derived(Math.max(...rows.map(({ median }) => median)));

async function run() {
	if (!stage) return;
	running = true;
	rows = [];
	await tick();
	try {
		rows = await compare({ content, scenario, target: stage, rounds: 15, warmup: 5 });
	} finally {
		running = false;
	}
}
</script>

<div class="toolbar">
	<label>
		Content
		<select bind:value={content} onchange={() => (rows = [])} disabled={running}>
			<option value="interactive">With components</option>
			<option value="static">Plain rich text</option>
		</select>
	</label>
	<label>
		Scenario
		<select bind:value={scenario} onchange={() => (rows = [])} disabled={running}>
			{#each scenarioNames as name}
				<option>{name}</option>
			{/each}
		</select>
	</label>
	<button type="button" class="primary" onclick={run} disabled={running}>
		{running ? 'Running…' : 'Run'}
	</button>
</div>

<div aria-live="polite">
	{#if rows.length > 0}
		<ul class="bars">
			{#each rows as { mode, median, ratio }}
				<li class={{ ours: mode === baseline }}>
					<span>{mode}</span>
					<span class="time">
						{median.toFixed(1)}
						ms
						{#if mode !== baseline}
							<span class="muted">{formatRatio(ratio)}</span>
						{/if}
					</span>
					<span class="bar" style:width="{(median / slowest) * 100}%"></span>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<div class="stage" bind:this={stage} aria-hidden="true" inert></div>
