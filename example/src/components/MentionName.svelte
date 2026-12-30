<script lang="ts">
import type { NodeComponentProps } from '../../../src/lib/index.ts';
import { people } from '../people.ts';

let { attrs }: NodeComponentProps<{ id: string }> = $props();

const name = $derived(people[attrs.id]?.name ?? attrs.id);
const initials = $derived(
	name
		.split(' ')
		.map((word) => word[0])
		.join('')
);
</script>

<span class="mention"
	><span
		class="mr-1.5 inline-grid align-middle size-5 place-items-center rounded-full bg-svelte/8 text-[0.625rem] font-semibold text-svelte"
		aria-hidden="true"
		>{initials}</span
	>{name}</span
>
