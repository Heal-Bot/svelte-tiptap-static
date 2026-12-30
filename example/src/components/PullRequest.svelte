<script lang="ts">
let { attrs }: { attrs: { title: string; number: number } } = $props();
let merged = $state(false);
let open = $state(false);

const checks = ['Lint', 'Types', 'Tests'];
</script>

<div class="pull-request">
	<div class="row">
		<span class={['status', { merged }]}>{merged ? 'Merged' : 'Open'}</span>
		<strong>{attrs.title}</strong>
		<span class="muted">#{attrs.number}</span>
	</div>
	<div class="row">
		<button type="button" aria-expanded={open} onclick={() => (open = !open)}>
			{open ? 'Hide' : 'Show'}
			checks
		</button>
		<button type="button" disabled={merged} onclick={() => (merged = true)}>Merge</button>
	</div>
	{#if open}
		<ul class="checks">
			{#each checks as check}
				<li>{check} passed</li>
			{/each}
		</ul>
	{/if}
</div>
