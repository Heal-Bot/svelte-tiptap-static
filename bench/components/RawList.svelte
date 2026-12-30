<script lang="ts">
import type { JSONContent } from '@tiptap/core';

let { documents, toHtml }: { documents: JSONContent[]; toHtml: (content: JSONContent) => string } =
	$props();
</script>

{#each documents as content}
	<div class="prose">{@html toHtml(content)}</div>
{/each}
