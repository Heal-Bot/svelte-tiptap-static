import { describe, expect, it } from 'vitest';
import { setupFixturePage } from './harness/page.ts';

const getPage = setupFixturePage();

describe('surfaces', () => {
	it('renders the same JSON differently side by side', async () => {
		const page = getPage();
		await page.evaluate(() => window.fixture.hydrateApp());
		const title = page.locator('#title');
		const html = await title.evaluate((element) => element.outerHTML);
		expect(html.replace(/<!--.*?-->/g, '')).toBe(
			'<h1 id="title" class="title"><span>Hello <span id="ada" class="mention">@ada</span><strong> &amp; welcome</strong></span></h1>'
		);
		expect(await page.locator('#body').getAttribute('class')).toBe('prose extra');
		expect(await page.locator('#body .chip').count()).toBe(1);
	});

	it('updates when the renderer prop changes', async () => {
		const page = getPage();
		await page.evaluate(() => window.fixture.hydrateApp());
		expect(await page.locator('div#switched .chip').count()).toBe(1);
		await page.locator('#switch').click();
		expect(await page.locator('h1#switched.title .mention').count()).toBe(1);
		expect(await page.locator('#switched .chip').count()).toBe(0);
	});

	it('updates when content gains and loses its components', async () => {
		const page = getPage();
		await page.evaluate(() => window.fixture.hydrateApp());
		const toggled = page.locator('div#toggled.prose.extra[data-kept="yes"]');
		const html = async () =>
			(await toggled.evaluate((element) => element.innerHTML)).replace(/<!--.*?-->/g, '');
		const plain = '<p>All <strong>static</strong></p>';
		expect(await html()).toBe(plain);
		await page.locator('#toggle').click();
		expect(await html()).toContain('<button type="button" class="chip">@ada 0</button>');
		await toggled.locator('.chip').click();
		expect(await toggled.locator('.chip').textContent()).toBe('@ada 1');
		await page.locator('#toggle').click();
		expect(await html()).toBe(plain);
		expect(await toggled.count()).toBe(1);
	});
});
