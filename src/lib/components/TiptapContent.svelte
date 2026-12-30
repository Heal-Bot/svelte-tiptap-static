<svelte:options preserveWhitespace={false} />

<script lang="ts">
import { singleHtml } from '../render/parts.js';
import type { TiptapContentProps } from '../types.js';
import Parts from './Parts.svelte';

let { renderer, content, as, class: className, ...rest }: TiptapContentProps = $props();

const parts = $derived(renderer.render(content));
const tag = $derived(as ?? renderer.as);
const classes = $derived(className ? [renderer.class, className] : renderer.class);
const html = $derived(singleHtml(parts));
</script>

<!--
	A plain div mounts faster than <svelte:element>, and {@html} is fastest as an element's only child.
	One flat {#if} is deliberate: nesting a second one inside the wrapper made mixed content slower.
-->
{#if tag === 'div' && html !== undefined}
	<div {...rest} class={classes}>{@html html}</div>
{:else if tag === 'div'}
	<div {...rest} class={classes}><Parts {parts} /></div>
{:else if html !== undefined}
	<svelte:element this={tag} {...rest} class={classes}>{@html html}</svelte:element>
{:else}
	<svelte:element this={tag} {...rest} class={classes}><Parts {parts} /></svelte:element>
{/if}
