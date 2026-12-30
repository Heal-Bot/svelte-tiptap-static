<!-- Under the editor's `white-space`, any whitespace this template added would show as blank lines. -->
<svelte:options preserveWhitespace={false} />

<script lang="ts">
import type { Part } from '../types.js';
import Parts from './Parts.svelte';

let { parts }: { parts: Part[] } = $props();
</script>

{#each parts as part}
	{#if typeof part === 'string'}
		{@html part}
	{:else if part.kind === 'element' && part.props.tag === 'p'}
		<!-- The most common parent of a component, and a plain element mounts faster than a dynamic one. -->
		<p {...part.props.attributes}><Parts parts={part.children} /></p>
	{:else if part.kind === 'element'}
		<svelte:element this={part.props.tag} xmlns={part.props.xmlns} {...part.props.attributes}
			><Parts parts={part.children} /></svelte:element
		>
	{:else if part.kind === 'node'}
		<part.component node={part.props.node} attrs={part.props.attrs}
			><Parts parts={part.children} /></part.component
		>
	{:else}
		<part.component mark={part.props.mark} attrs={part.props.attrs}
			><Parts parts={part.children} /></part.component
		>
	{/if}
{/each}
