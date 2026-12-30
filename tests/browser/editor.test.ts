import { describe, expect, it } from 'vitest';
import { setupFixturePage } from './harness/page.ts';

const getPage = setupFixturePage();

it('matches what a real Tiptap editor outputs', async () => {
	const page = getPage();
	const results = await page.evaluate(() => window.fixture.compareWithEditor());
	expect(results.length).toBeGreaterThan(5);
	for (const { name, ours, editor } of results) {
		expect(ours, name).toBe(editor);
	}
});

it('is as tall as the editor, with no extra whitespace or missing empty lines', async () => {
	const page = getPage();
	const results = await page.evaluate(() => window.fixture.layoutUnderEditorCss());
	expect(results).toHaveLength(4);
	for (const { name, reference, html, elements } of results) {
		expect(reference.height, name).toBeGreaterThan(0);
		expect(html, name).toEqual(reference);
		expect(elements, name).toEqual(reference);
	}
});

it('puts SVG and HTML elements in the same namespaces as the editor', async () => {
	const { expected, actual } = await getPage().evaluate(() => window.fixture.svgNamespaces());
	expect(expected).toContain('circle http://www.w3.org/2000/svg');
	expect(expected).toContain('div http://www.w3.org/1999/xhtml');
	expect(actual).toEqual([expected, expected, expected, expected]);
});

describe('attributes', () => {
	it.each([
		['flags', 'flags'],
		['tasks', 'tasksWithMention'],
		['paragraphs', 'tasksWithMention']
	] as const)('match the editor as a string, mounted and hydrated: %s', async (name, content) => {
		const page = getPage();
		const response = await page.request.get(new URL(`/render/${content}`, page.url()).href);
		const body = await response.text();
		const result = await page.evaluate(
			([key, html]) => window.fixture.attributesByPath(key, html),
			[name, body] as const
		);
		expect(result.editor.length).toBeGreaterThan(0);
		expect(result.html).toEqual(result.editor);
		expect(result.mounted).toEqual(result.editor);
		expect(result.hydrated).toEqual(result.editor);
		expect(result.keptNode).toBe(true);
	});
});
