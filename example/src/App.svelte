<script lang="ts">
import BellIcon from '@lucide/svelte/icons/bell';
import { Button } from '@/components/ui/button/index.js';
import { TiptapContent } from '../../src/lib/index.ts';
import Benchmark from './Benchmark.svelte';
import { line } from './content.ts';
import { post, preview, title } from './extensions.ts';
import Playground from './Playground.svelte';

const repository = 'https://github.com/Heal-Bot/svelte-tiptap-static';
</script>

<div class="mx-auto max-w-6xl px-5 sm:px-8">
	<header class="flex items-center justify-between py-5">
		<span class="font-mono text-sm font-medium">svelte-tiptap-static</span>
		<Button variant="outline" size="sm" href={repository}>GitHub</Button>
	</header>

	<main>
		<div class="max-w-3xl pt-10 pb-10 sm:pt-14 sm:pb-12">
			<h1 class="text-4xl font-semibold tracking-[-0.04em] text-balance sm:text-6xl">
				Tiptap content, without the Tiptap editor
			</h1>
			<p class="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
				Your saved documents become plain HTML, with real Svelte components only where you need
				them. Type in the editor to try it.
			</p>
		</div>

		<Playground />

		<section class="section">
			<div>
				<h2>Benchmarks</h2>
				<p>
					Time to put a page of posts or messages on screen, compared with what Tiptap gives you.
				</p>
			</div>
			<div class="min-w-0"><Benchmark /></div>
		</section>

		<section class="section">
			<div>
				<h2>One document, three places</h2>
				<p>
					Give each place its own renderer, with its own components and behavior. The same JSON can
					be a post, a title or a notification.
				</p>
			</div>
			<div class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
				<div class="place">
					<p><span class="font-medium text-foreground">Post</span> · Hover me</p>
					<TiptapContent renderer={post} content={line} />
				</div>
				<div class="place">
					<p><span class="font-medium text-foreground">Title</span> · Plain HTML, no components</p>
					<TiptapContent renderer={title} content={line} />
				</div>
				<div class="place">
					<p>
						<span class="font-medium text-foreground">Notification</span> · An avatar and full name
					</p>
					<div class="flex w-fit max-w-full items-center gap-3 rounded-lg border bg-card px-4 py-3">
						<BellIcon class="size-4 shrink-0 text-muted-foreground" />
						<TiptapContent renderer={preview} content={line} />
					</div>
				</div>
			</div>
		</section>
	</main>

	<footer
		class="mt-24 flex flex-wrap justify-between gap-4 border-t py-8 text-sm text-muted-foreground"
	>
		<p>
			Adapted from work at
			<a class="underline underline-offset-4 hover:text-foreground" href="https://reintersect.com/"
				>Reintersect</a
			>. MIT licensed.
		</p>
		<a class="underline underline-offset-4 hover:text-foreground" href="{repository}#readme"
			>Read the docs</a
		>
	</footer>
</div>
