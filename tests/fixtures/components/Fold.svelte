<script lang="ts">
import type { NodeComponentProps } from '../../../src/lib/index.ts';

let { children }: NodeComponentProps = $props();
let open = $state(true);
</script>

<section class="fold">
	<button type="button" onclick={() => (open = !open)}>{open ? 'Hide' : 'Show'}</button>
	{#if open}
		<div class="fold-body">{@render children()}</div>
	{/if}
</section>
