import { scenarioNames } from './fixtures.ts';
import { compare, comparisons, type ModeName, measure, measureFirstLoad } from './modes.ts';

function target(): HTMLElement {
	const element = document.getElementById('target');
	if (!element) throw new Error('Missing #target');
	return element;
}

type Case = Pick<Parameters<typeof compare>[0], 'content' | 'scenario' | 'unusedCount'>;

const api = {
	cases: (['static', 'interactive'] as const).flatMap((content) =>
		scenarioNames.map((scenario): Case => ({ content, scenario }))
	),
	/** The regular interactive cases are the ones with no unused extensions. */
	extensionCases: [10, 25, 50].flatMap((unusedCount) =>
		(['10 posts', '50 messages'] as const).map((scenario) => ({
			content: 'interactive' as const,
			scenario,
			unusedCount
		}))
	),
	run: (options: Case & { rounds: number; warmup: number }) =>
		compare({ ...options, target: target() }),
	firstLoadModes: comparisons.interactive,
	firstLoad: (mode: ModeName) => measureFirstLoad(mode, target()),
	/** What each mode shows, so a mode that renders less cannot look fast. */
	shown: (given: Case) =>
		comparisons[given.content].map((mode) => {
			let text = '';
			let elements: number[] = [];
			measure({
				...given,
				mode,
				target: target(),
				inspect: (element) => {
					text = element.textContent;
					elements = ['button', 'img', 'a', 'strong', 'li', 'pre'].map(
						(selector) => element.querySelectorAll(selector).length
					);
				}
			});
			return { mode, text, elements };
		})
};

declare global {
	interface Window {
		bench: typeof api;
	}
}

window.bench = api;
