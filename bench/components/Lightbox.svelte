<script lang="ts">
let { attrs }: { attrs: { src: string; alt: string } } = $props();
let open = $state(false);
</script>

<button type="button" class="lightbox" aria-expanded={open} onclick={() => (open = !open)}>
	<img src={attrs.src} alt={attrs.alt} width={open ? 640 : 320} height={open ? 360 : 180}>
</button>
