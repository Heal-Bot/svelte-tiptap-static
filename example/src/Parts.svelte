<script lang="ts">
import type { Part } from '../../src/lib/index.ts';
import Parts from './Parts.svelte';

let { parts }: { parts: Part[] } = $props();

function name(part: Exclude<Part, string>): string {
	if (part.kind === 'element') return `<${part.props.tag}>`;
	return part.kind === 'node' ? part.props.node.type.name : part.props.mark.type.name;
}
</script>

<ol class="grid grid-cols-[minmax(0,1fr)] gap-2 font-mono text-xs leading-relaxed">
	{#each parts as part}
		<li>
			{#if typeof part === 'string'}
				<div class="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
					<span class="text-muted-foreground">html</span>
					<code class="wrap-anywhere">{part}</code>
				</div>
			{:else}
				<div class="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
					<span class={part.kind === 'element' ? 'text-muted-foreground' : 'text-svelte'}>
						{part.kind === 'element' ? 'element' : 'component'}
					</span>
					<code class={part.kind === 'element' ? '' : 'font-semibold'}>{name(part)}</code>
				</div>
				{#if part.children.length > 0}
					<div class="mt-2 ml-1 border-l pl-4"><Parts parts={part.children} /></div>
				{/if}
			{/if}
		</li>
	{/each}
</ol>
