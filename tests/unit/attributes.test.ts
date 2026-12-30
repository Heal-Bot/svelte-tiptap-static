import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { TiptapContent } from '../../src/lib/index.ts';
import { flags, tasks, tasksWithMention } from '../fixtures/documents.ts';
import { asElements, asHtml } from '../fixtures/renderers.ts';

describe('true and false attributes', () => {
	it('writes data-checked on static task items', () => {
		const [html] = asHtml.render(tasks);
		expect(html).toContain('<li data-checked="true" data-type="taskItem">');
		expect(html).toContain('<li data-checked="false" data-type="taskItem">');
	});

	it('writes data-checked on server-rendered task items that hold a component', () => {
		const { body } = render(TiptapContent, {
			props: { renderer: asElements, content: tasksWithMention }
		});
		expect(asElements.render(tasksWithMention)[0]).toMatchObject({ kind: 'element' });
		expect(body.match(/data-checked="(true|false)"/g)).toEqual([
			'data-checked="true"',
			'data-checked="false"',
			'data-checked="false"'
		]);
		expect(body.match(/class="chip"/g)).toHaveLength(2);
	});

	it('server-renders the same attributes on an element that holds a component', () => {
		const { body } = render(TiptapContent, { props: { renderer: asElements, content: flags } });
		const [, tag = ''] = /<section([^>]*)>/.exec(body) ?? [];
		for (const attribute of [
			'contenteditable="false"',
			'draggable="true"',
			'spellcheck="false"',
			'aria-hidden="false"',
			'data-on="true"',
			'data-off="false"',
			'data-empty=""',
			'data-zero="0"'
		]) {
			expect(tag).toContain(attribute);
		}
		expect(tag).not.toMatch(/data-(null|undefined)/);
		// Svelte's server renderer blanks the value of a boolean attribute. It stays present, which is
		// all the browser looks at, and hydration restores the text.
		for (const name of ['checked', 'disabled', 'open', 'hidden', 'inert']) {
			expect(tag).toMatch(new RegExp(` ${name}=`));
		}
	});
});
