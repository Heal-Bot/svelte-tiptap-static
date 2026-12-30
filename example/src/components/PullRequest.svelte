<script lang="ts">
import CheckIcon from '@lucide/svelte/icons/check';
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import MergeIcon from '@lucide/svelte/icons/git-merge';
import PullRequestIcon from '@lucide/svelte/icons/git-pull-request';
import { Button, buttonVariants } from '@/components/ui/button/index.js';
import * as Collapsible from '@/components/ui/collapsible/index.js';

let { attrs }: { attrs: { title: string; number: number } } = $props();
let merged = $state(false);

const checks = ['Lint', 'Types', 'Tests'];
</script>

<div data-island class="rounded-lg border bg-background/60 text-sm whitespace-normal">
	<Collapsible.Root>
		<div class="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
			<span class={merged ? 'text-merged' : 'text-open'}>
				{#if merged}
					<MergeIcon class="size-4" />
				{:else}
					<PullRequestIcon class="size-4" />
				{/if}
			</span>
			<div class="min-w-40 flex-1">
				<p class="leading-snug font-medium">{attrs.title}</p>
				<p class="text-xs text-muted-foreground">#{attrs.number} · {merged ? 'Merged' : 'Open'}</p>
			</div>
			<div class="flex items-center gap-1.5">
				<Collapsible.Trigger class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
					Checks
					<ChevronDownIcon class="transition-transform in-aria-expanded:rotate-180" />
				</Collapsible.Trigger>
				<Button size="sm" variant="outline" disabled={merged} onclick={() => (merged = true)}>
					{merged ? 'Merged' : 'Merge'}
				</Button>
			</div>
		</div>
		<Collapsible.Content>
			<ul class="grid gap-1 border-t p-3 text-xs text-muted-foreground">
				{#each checks as check}
					<li class="flex items-center gap-2"><CheckIcon class="size-3.5 text-open" />{check}</li>
				{/each}
			</ul>
		</Collapsible.Content>
	</Collapsible.Root>
</div>
