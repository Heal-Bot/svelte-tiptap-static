<script lang="ts">
import type { Part } from '../../src/lib/index.ts';
import Parts from './Parts.svelte';

let { parts }: { parts: Part[] } = $props();

function name(part: Exclude<Part, string>): string {
	if (part.kind === 'element') return `<${part.props.tag}>`;
	return part.kind === 'node' ? part.props.node.type.name : part.props.mark.type.name;
}
</script>

<ol class="parts">
	{#each parts as part}
		<li>
			{#if typeof part === 'string'}
				<span class="kind">html</span>
				<code>{part}</code>
			{:else}
				<span class={['kind', { component: part.kind !== 'element' }]}>
					{part.kind === 'element' ? 'element' : 'component'}
				</span>
				<code>{name(part)}</code>
				{#if part.children.length > 0}
					<Parts parts={part.children} />
				{/if}
			{/if}
		</li>
	{/each}
</ol>
