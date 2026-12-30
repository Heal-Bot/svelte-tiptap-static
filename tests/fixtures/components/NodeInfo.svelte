<script lang="ts">
import type { NodeComponentProps } from '../../../src/lib/index.ts';

let { node }: NodeComponentProps = $props();
</script>

<b>{node.type.name}</b>
