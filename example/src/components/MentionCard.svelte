<script lang="ts">
import type { NodeComponentProps } from '../../../src/lib/index.ts';
import { people } from '../people.ts';

let { attrs }: NodeComponentProps<{ id: string }> = $props();
let following = $state(false);

const person = $derived(people[attrs.id]);
</script>

<!--
	Spans, because a mention sits inside a paragraph and a div there would be invalid HTML.
	The card has to touch the button, or the space between them shows up after the name.
-->
<span class="mention-card"
	><button type="button" class="mention">@{attrs.id}</button
	><span class="card">
		<strong>{person?.name ?? attrs.id}</strong>
		<span>{person?.about ?? 'New here'}</span>
		<button type="button" aria-pressed={following} onclick={() => (following = !following)}>
			{following ? 'Following' : 'Follow'}
		</button>
	</span></span
>
