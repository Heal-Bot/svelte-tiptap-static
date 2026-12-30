<script lang="ts">
let { attrs }: { attrs: { id: string } } = $props();
let clicks = $state(0);
</script>

<button type="button" class="chip" onclick={() => (clicks += 1)}>@{attrs.id} {clicks}</button>
