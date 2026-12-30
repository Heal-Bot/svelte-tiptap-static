<script lang="ts">
import { Button } from '@/components/ui/button/index.js';
import * as Popover from '@/components/ui/popover/index.js';
import type { NodeComponentProps } from '../../../src/lib/index.ts';
import { people } from '../people.ts';

let { attrs }: NodeComponentProps<{ id: string }> = $props();
let following = $state(false);

const person = $derived(people[attrs.id]);
</script>

<!--
	A span, because a mention sits inside a paragraph and a div there would be invalid HTML.
	Nothing may separate the tags, or the space between them shows up after the name.
-->
<span data-island
	><Popover.Root
		><Popover.Trigger
			class="mention cursor-pointer underline decoration-svelte/60 decoration-dotted underline-offset-4 hover:decoration-svelte hover:decoration-solid"
			openOnHover
			>@{attrs.id}</Popover.Trigger
		><Popover.Content class="w-64 gap-3 p-4" align="start">
			<div>
				<p class="font-medium">{person?.name ?? attrs.id}</p>
				<p class="text-muted-foreground">{person?.about ?? 'New here'}</p>
			</div>
			<Button
				size="sm"
				variant={following ? 'secondary' : 'default'}
				aria-pressed={following}
				onclick={() => (following = !following)}
			>
				{following ? 'Following' : 'Follow'}
			</Button>
		</Popover.Content></Popover.Root
	></span
>
