<script lang="ts">
import type { MarkComponentProps } from '../../../src/lib/index.ts';

let { attrs, mark, children }: MarkComponentProps<{ href: string }> = $props();
</script>

<span class="link-card" data-mark={mark.type.name} data-href={attrs.href}
	>{@render children()}</span
>
