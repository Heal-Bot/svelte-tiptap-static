<script lang="ts">
let { attrs }: { attrs: { id: string } } = $props();
</script>

<span id={attrs.id} class="mention">@{attrs.id}</span>
