<script lang="ts">
import { Editor } from '@tiptap/core';
import { onMount } from 'svelte';
import { TiptapContent } from '../../src/lib/index.ts';
import { mention, text } from '../../tests/fixtures/builders.ts';
import { draft, image, pullRequest } from './content.ts';
import { extensions, post } from './extensions.ts';
import Parts from './Parts.svelte';

const views = ['Rendered', 'Parts', 'JSON'] as const;

let element = $state<HTMLElement>();
let editor: Editor | undefined;
let content = $state.raw(draft);
let active = $state.raw<string[]>([]);
let view = $state<(typeof views)[number]>('Rendered');

const formats = [
	{ label: 'Bold', name: 'bold', run: (e: Editor) => e.chain().focus().toggleBold().run() },
	{ label: 'Italic', name: 'italic', run: (e: Editor) => e.chain().focus().toggleItalic().run() },
	{
		label: 'Heading',
		name: 'heading',
		run: (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run()
	},
	{
		label: 'List',
		name: 'bulletList',
		run: (e: Editor) => e.chain().focus().toggleBulletList().run()
	},
	{
		label: 'Quote',
		name: 'blockquote',
		run: (e: Editor) => e.chain().focus().toggleBlockquote().run()
	}
];
const inserts = [
	{ label: 'Mention', content: [mention('alan'), text(' ')] },
	{ label: 'Pull request', content: pullRequest },
	{ label: 'Image', content: image }
];

onMount(() => {
	const created = new Editor({
		element,
		extensions,
		content: draft,
		editorProps: { attributes: { class: 'prose', 'aria-label': 'Editor' } },
		onUpdate: ({ editor }) => (content = editor.getJSON()),
		onTransaction: ({ editor }) =>
			(active = formats.filter(({ name }) => editor.isActive(name)).map(({ name }) => name))
	});
	editor = created;
	return () => created.destroy();
});
</script>

<div class="playground">
	<section class="panel" aria-labelledby="editor-label">
		<header>
			<h2 id="editor-label">Tiptap editor</h2>
			<div class="toolbar">
				{#each formats as { label, name, run }}
					<button
						type="button"
						aria-pressed={active.includes(name)}
						onclick={() => editor && run(editor)}
					>
						{label}
					</button>
				{/each}
			</div>
			<div class="toolbar">
				<span class="muted">Insert</span>
				{#each inserts as { label, content }}
					<button
						type="button"
						onclick={() => editor?.chain().focus().insertContent(content).run()}
					>
						{label}
					</button>
				{/each}
			</div>
		</header>
		<div class="panel-body" bind:this={element}></div>
	</section>

	<section class="panel" aria-labelledby="output-label">
		<header>
			<h2 id="output-label">svelte-tiptap-static</h2>
			<div class="toolbar">
				{#each views as name}
					<button type="button" aria-pressed={view === name} onclick={() => (view = name)}>
						{name}
					</button>
				{/each}
			</div>
		</header>
		<div class="panel-body">
			{#if view === 'Rendered'}
				<TiptapContent renderer={post} {content} />
			{:else if view === 'Parts'}
				<Parts parts={post.render(content)} />
			{:else}
				<pre class="source">{JSON.stringify(content, null, 2)}</pre>
			{/if}
		</div>
	</section>
</div>
