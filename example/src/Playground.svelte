<script lang="ts">
import MentionIcon from '@lucide/svelte/icons/at-sign';
import BoldIcon from '@lucide/svelte/icons/bold';
import PullRequestIcon from '@lucide/svelte/icons/git-pull-request';
import HeadingIcon from '@lucide/svelte/icons/heading-2';
import ImageIcon from '@lucide/svelte/icons/image';
import ItalicIcon from '@lucide/svelte/icons/italic';
import ListIcon from '@lucide/svelte/icons/list';
import QuoteIcon from '@lucide/svelte/icons/text-quote';
import { type ChainedCommands, Editor } from '@tiptap/core';
import { onMount } from 'svelte';
import { Button } from '@/components/ui/button/index.js';
import { Label } from '@/components/ui/label/index.js';
import { Switch } from '@/components/ui/switch/index.js';
import * as Tabs from '@/components/ui/tabs/index.js';
import * as ToggleGroup from '@/components/ui/toggle-group/index.js';
import * as Tooltip from '@/components/ui/tooltip/index.js';
import type { Part } from '../../src/lib/index.ts';
import { TiptapContent } from '../../src/lib/index.ts';
import { mention, text } from '../../tests/fixtures/builders.ts';
import { draft, image, pullRequest } from './content.ts';
import { extensions, post } from './extensions.ts';
import Parts from './Parts.svelte';

const formats = [
	{ name: 'bold', label: 'Bold', icon: BoldIcon, run: (c: ChainedCommands) => c.toggleBold() },
	{
		name: 'italic',
		label: 'Italic',
		icon: ItalicIcon,
		run: (c: ChainedCommands) => c.toggleItalic()
	},
	{
		name: 'heading',
		label: 'Heading',
		icon: HeadingIcon,
		run: (c: ChainedCommands) => c.toggleHeading({ level: 2 })
	},
	{
		name: 'bulletList',
		label: 'List',
		icon: ListIcon,
		run: (c: ChainedCommands) => c.toggleBulletList()
	},
	{
		name: 'blockquote',
		label: 'Quote',
		icon: QuoteIcon,
		run: (c: ChainedCommands) => c.toggleBlockquote()
	}
];
const inserts = [
	{ label: 'Insert a mention', icon: MentionIcon, content: [mention('alan'), text(' ')] },
	{ label: 'Insert a pull request', icon: PullRequestIcon, content: pullRequest },
	{ label: 'Insert an image', icon: ImageIcon, content: image }
];

let element = $state<HTMLElement>();
let editor: Editor | undefined;
let content = $state.raw(draft);
let active = $state.raw<string[]>([]);
let view = $state('rendered');
let highlight = $state(true);

const parts = $derived(post.render(content));
const counts = $derived(count(parts));

function count(list: Part[]): { html: number; components: number } {
	const total = { html: 0, components: 0 };
	for (const part of list) {
		if (typeof part === 'string') {
			total.html += 1;
			continue;
		}
		if (part.kind !== 'element') total.components += 1;
		const inside = count(part.children);
		total.html += inside.html;
		total.components += inside.components;
	}
	return total;
}

onMount(() => {
	const created = new Editor({
		element,
		extensions,
		content: draft,
		editorProps: {
			attributes: {
				class: 'prose',
				'aria-label': 'Editor',
				// Grammarly adds its own elements to the page and gets in the way of the editor.
				'data-gramm': 'false',
				'data-gramm_editor': 'false',
				'data-enable-grammarly': 'false'
			}
		},
		onUpdate: ({ editor }) => (content = editor.getJSON()),
		onTransaction: ({ editor }) =>
			(active = formats.filter(({ name }) => editor.isActive(name)).map(({ name }) => name))
	});
	editor = created;
	return () => created.destroy();
});
</script>

<figure>
	<figcaption
		class="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted-foreground"
	>
		<p>
			The static version is
			<span class="font-medium text-foreground tabular-nums"
				>{counts.components}
				{counts.components === 1 ? 'Svelte component' : 'Svelte components'}</span
			>
			and {counts.html} {counts.html === 1 ? 'string' : 'strings'} of plain HTML.
		</p>
		<Label class="text-foreground">
			<Switch
				bind:checked={highlight}
				disabled={view !== 'rendered'}
				class="data-checked:bg-svelte"
			/>
			Highlight the components
		</Label>
	</figcaption>

	<Tabs.Root
		bind:value={view}
		class="grid gap-0 overflow-hidden rounded-xl border bg-card lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:grid-flow-col"
	>
		<Tooltip.Provider delayDuration={300}>
			<header class="pane-header">
				<h2 class="mr-auto text-sm font-medium max-sm:w-full">Tiptap editor</h2>
				<ToggleGroup.Root
					type="multiple"
					size="sm"
					spacing={0.5}
					aria-label="Formatting"
					bind:value={() => active, () => {}}
				>
					{#each formats as { name, label, icon: Icon, run }}
						<Tooltip.Root>
							<Tooltip.Trigger onclick={() => editor && run(editor.chain().focus()).run()}>
								{#snippet child({ props })}
									<ToggleGroup.Item
										{...props}
										value={name}
										aria-label={label}
										class="px-1.5 pointer-coarse:h-10 pointer-coarse:min-w-8"
									>
										<Icon />
									</ToggleGroup.Item>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>{label}</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</ToggleGroup.Root>
				<span class="mx-1 h-4 w-px bg-border"></span>
				{#each inserts as { label, icon: Icon, content }}
					<Tooltip.Root>
						<Tooltip.Trigger onclick={() => editor?.chain().focus().insertContent(content).run()}>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									size="icon-sm"
									aria-label={label}
									class="pointer-coarse:h-10 pointer-coarse:w-8"
								>
									<Icon />
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>{label}</Tooltip.Content>
					</Tooltip.Root>
				{/each}
			</header>
		</Tooltip.Provider>
		<div class="pane editor" bind:this={element}></div>

		<header class="pane-header border-t lg:border-t-0 lg:border-l">
			<h2 class="mr-auto text-sm font-medium">svelte-tiptap-static</h2>
			<Tabs.List>
				<Tabs.Trigger value="rendered">Rendered</Tabs.Trigger>
				<Tabs.Trigger value="parts">Parts</Tabs.Trigger>
				<Tabs.Trigger value="json">JSON</Tabs.Trigger>
			</Tabs.List>
		</header>
		<div class="relative min-w-0 lg:border-l">
			<Tabs.Content value="rendered" class="pane text-base">
				<TiptapContent renderer={post} {content} data-highlight={highlight || undefined} />
			</Tabs.Content>
			<Tabs.Content value="parts" class="source">
				<Parts {parts} />
			</Tabs.Content>
			<Tabs.Content value="json" class="source">
				<pre class="font-mono text-xs leading-relaxed">{JSON.stringify(content, null, 2)}</pre>
			</Tabs.Content>
		</div>
	</Tabs.Root>
</figure>
