<script lang="ts">
import { TiptapContent } from '../../../src/lib/index.ts';
import { greeting, plain, rich } from '../../fixtures/documents.ts';
import { surfaces } from '../../fixtures/renderers.ts';

let content = $state.raw(plain);
let surface = $state<keyof typeof surfaces>('body');
</script>

<TiptapContent renderer={surfaces.title} content={greeting} id="title" />
<TiptapContent renderer={surfaces.body} content={greeting} id="body" class="extra" as="article" />
<TiptapContent renderer={surfaces.body} content={rich} id="rich" />

<button type="button" id="switch" onclick={() => (surface = 'title')}>Switch</button>
<TiptapContent renderer={surfaces[surface]} content={greeting} id="switched" />

<button type="button" id="toggle" onclick={() => (content = content === plain ? greeting : plain)}>
	Toggle
</button>
<TiptapContent renderer={surfaces.body} {content} id="toggled" class="extra" data-kept="yes" />
