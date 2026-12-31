import { compare } from '../../bench/modes.ts';

declare global {
	interface Window {
		compare: typeof compare;
	}
}

window.compare = compare;
