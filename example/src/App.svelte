<script lang="ts">
import { TiptapContent } from '../../src/lib/index.ts';
import Benchmark from './Benchmark.svelte';
import { line } from './content.ts';
import { post, preview, title } from './extensions.ts';
import Playground from './Playground.svelte';

const places = [
	{ name: 'Post', renderer: post },
	{ name: 'Title', renderer: title },
	{ name: 'Notification', renderer: preview }
];
</script>

<main>
	<header class="intro">
		<h1>svelte-tiptap-static</h1>
		<p>
			Show saved Tiptap content in Svelte without loading the Tiptap editor. Type on the left. The
			right side is plain HTML, with Svelte components for the mentions, pull request and image.
		</p>
	</header>

	<Playground />

	<section class="section">
		<h2>One document, three places</h2>
		<p>Each renderer has its own extensions, so the same JSON can look different in each spot.</p>
		<div class="places">
			{#each places as { name, renderer }}
				<div>
					<span class="muted">{name}</span>
					<TiptapContent {renderer} content={line} />
				</div>
			{/each}
		</div>
	</section>

	<section class="section">
		<h2>Benchmark</h2>
		<p>
			Runs in this tab. <code>pnpm dev</code> uses slower development builds, so use
			<code>pnpm bench</code> for real numbers.
		</p>
		<Benchmark />
	</section>
</main>
