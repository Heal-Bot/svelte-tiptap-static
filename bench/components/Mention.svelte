<script lang="ts">
let { attrs }: { attrs: { id: string } } = $props();
let open = $state(false);
</script>

<button type="button" class="mention" aria-pressed={open} onclick={() => (open = !open)}>
	@{attrs.id}
</button>
