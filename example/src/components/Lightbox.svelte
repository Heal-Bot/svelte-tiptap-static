<script lang="ts">
import ExpandIcon from '@lucide/svelte/icons/maximize-2';
import * as Dialog from '@/components/ui/dialog/index.js';
import type { NodeComponentProps } from '../../../src/lib/index.ts';

let { attrs }: NodeComponentProps<{ src: string; alt: string }> = $props();
</script>

<div data-island class="rounded-lg whitespace-normal">
	<Dialog.Root>
		<Dialog.Trigger
			class="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			<img src={attrs.src} alt={attrs.alt}>
			<span
				class="absolute top-2 right-2 rounded-md bg-black/55 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
			>
				<ExpandIcon class="size-3.5" />
			</span>
		</Dialog.Trigger>
		<Dialog.Content class="p-3 sm:max-w-4xl">
			<Dialog.Header class="px-1 pt-1">
				<Dialog.Title>{attrs.alt}</Dialog.Title>
			</Dialog.Header>
			<img src={attrs.src} alt={attrs.alt} class="w-full rounded-lg">
		</Dialog.Content>
	</Dialog.Root>
</div>
