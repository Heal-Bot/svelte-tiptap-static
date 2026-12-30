import { getSchema, type JSONContent, mergeAttributes } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import StarterKit from '@tiptap/starter-kit';
import { renderToHTMLString } from '@tiptap/static-renderer/pm/html-string';
import { describe, expect, it } from 'vitest';
import { createStaticRenderer } from '../../src/lib/index.ts';
import { isCompat } from '../compat/tiptap.ts';
import { starterKitDocuments, tasks, withEmptyLines } from '../fixtures/documents.ts';

const extensions = [StarterKit];
const renderer = createStaticRenderer({ extensions });

function typeNames(content: JSONContent, found = new Set<string>()): Set<string> {
	if (content.type) found.add(content.type);
	for (const mark of content.marks ?? []) found.add(mark.type);
	for (const child of content.content ?? []) typeNames(child, found);
	return found;
}

// Early versions of Tiptap's renderer skip escaping and nest marks the wrong way round. On those,
// browser/editor.test.ts still compares this package with the editor itself.
describe.skipIf(isCompat)('parity with @tiptap/static-renderer', () => {
	it.each(Object.entries(starterKitDocuments))('%s', (_name, content) => {
		const parts = renderer.render(content);
		expect(parts).toHaveLength(1);
		expect(parts[0]).toBe(withEmptyLines(renderToHTMLString({ content, extensions }), '<br/>'));
	});

	it('task lists', () => {
		const withTasks = [StarterKit, TaskList, TaskItem];
		expect(createStaticRenderer({ extensions: withTasks }).render(tasks)).toEqual([
			renderToHTMLString({ content: tasks, extensions: withTasks })
		]);
	});
});

it('covers every StarterKit node and mark', () => {
	const schema = getSchema(extensions);
	const covered = new Set(
		Object.values(starterKitDocuments).flatMap((content) => [...typeNames(content)])
	);
	const known = [...Object.keys(schema.nodes), ...Object.keys(schema.marks)];
	expect([...covered].sort()).toEqual(known.sort());
});

it('runs against the Tiptap version it claims to', () => {
	// Only old versions let __proto__ through.
	const merged = mergeAttributes({}, JSON.parse('{"__proto__": {"polluted": true}}'));
	expect('polluted' in merged).toBe(isCompat);
});
