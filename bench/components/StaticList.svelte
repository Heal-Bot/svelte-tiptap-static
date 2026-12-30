<script lang="ts">
import type { JSONContent } from '@tiptap/core';
import { type StaticRenderer, TiptapContent } from '../../src/lib/index.ts';

let { renderer, documents }: { renderer: StaticRenderer; documents: JSONContent[] } = $props();
</script>

{#each documents as content}
	<TiptapContent {renderer} {content} class="prose" />
{/each}
