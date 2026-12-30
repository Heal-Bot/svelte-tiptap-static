import { type Browser, chromium, type Page } from 'playwright';
import { afterAll, afterEach, beforeAll, beforeEach, expect, inject } from 'vitest';
import type {} from './client.ts';

/** Opens the fixture app before each test, and fails the test if the page logged a problem. */
export function setupFixturePage(): () => Page {
	let browser: Browser;
	let page: Page;
	let problems: string[];

	beforeAll(async () => {
		browser = await chromium.launch();
	});

	afterAll(() => browser?.close());

	beforeEach(async () => {
		problems = [];
		page = await browser.newPage();
		page.on('console', (message) => {
			if (['warning', 'error'].includes(message.type())) problems.push(message.text());
		});
		page.on('pageerror', (error) => problems.push(error.message));
		const response = await page.goto(inject('fixtureUrl'));
		if (!response?.ok()) throw new Error(`The fixture app failed: ${await response?.text()}`);
		await page.waitForFunction(() => 'fixture' in window);
	});

	afterEach(async () => {
		await page.close();
		expect(problems).toEqual([]);
	});

	return () => page;
}
