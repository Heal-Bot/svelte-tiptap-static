import { describe, expect, it } from 'vitest';
import { setupFixturePage } from './harness/page.ts';

const getPage = setupFixturePage();

describe('hydration', () => {
	it('keeps every server-rendered element and its markup', async () => {
		const page = getPage();
		const before = await page.evaluate(() => {
			window.serverNodes = [...document.querySelectorAll('#app *')];
			return window.serverNodes.map((element) => element.outerHTML.replace(/<!--.*?-->/g, ''));
		});
		expect(before.length).toBeGreaterThan(30);
		await page.evaluate(() => window.fixture.hydrateApp());
		const after = await page.evaluate(() => {
			const now = [...document.querySelectorAll('#app *')];
			return {
				sameNodes:
					now.length === window.serverNodes.length &&
					now.every((element, index) => element === window.serverNodes[index]),
				html: now.map((element) => element.outerHTML.replace(/<!--.*?-->/g, ''))
			};
		});
		expect(after.sameNodes).toBe(true);
		expect(after.html).toEqual(before);
	});

	it('makes components interactive, including inside other components', async () => {
		const page = getPage();
		await page.evaluate(() => window.fixture.hydrateApp());
		for (const id of ['grace', 'edsger']) {
			const chip = page.locator('#rich .chip', { hasText: `@${id}` });
			await chip.click();
			expect(await chip.textContent()).toBe(`@${id} 1`);
		}
		await page.locator('.fold > button').click();
		expect(await page.locator('.fold-body').count()).toBe(0);
	});
});
