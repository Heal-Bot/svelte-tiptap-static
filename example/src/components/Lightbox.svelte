<script lang="ts">
import type { NodeComponentProps } from '../../../src/lib/index.ts';

let { attrs }: NodeComponentProps<{ src: string; alt: string }> = $props();
let dialog = $state<HTMLDialogElement>();
</script>

<div class="image">
	<button type="button" class="thumbnail" onclick={() => dialog?.showModal()}>
		<img src={attrs.src} alt={attrs.alt}>
	</button>
	<dialog bind:this={dialog} class="lightbox" aria-label={attrs.alt}>
		<form method="dialog">
			<img src={attrs.src} alt={attrs.alt}>
			<button type="submit">Close</button>
		</form>
	</dialog>
</div>
