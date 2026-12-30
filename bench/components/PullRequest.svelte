<script lang="ts">
let { attrs }: { attrs: { title: string; status: string } } = $props();
let open = $state(false);
</script>

<div class="pull-request">
	<strong>{attrs.title}</strong>
	<span>{attrs.status}</span>
	<button type="button" aria-expanded={open} onclick={() => (open = !open)}>Details</button>
	{#if open}
		<p>Checks for {attrs.title}</p>
	{/if}
</div>
