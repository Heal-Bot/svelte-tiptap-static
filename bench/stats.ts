export interface Row {
	content: string;
	scenario: string;
	mode: string;
	median: number;
	p90: number;
	ratio: number;
	samples: number;
}

interface SummarizeOptions {
	content: string;
	scenario: string;
	samples: Map<string, number[]>;
	/** The mode whose median is 1x. */
	baseline: string;
}

export function quantile(samples: number[], q: number): number {
	const sorted = [...samples].sort((a, b) => a - b);
	const position = (sorted.length - 1) * q;
	const lower = sorted[Math.floor(position)] ?? 0;
	const upper = sorted[Math.ceil(position)] ?? lower;
	return lower + (upper - lower) * (position % 1);
}

export function summarize({ content, scenario, samples, baseline }: SummarizeOptions): Row[] {
	const base = quantile(samples.get(baseline) ?? [], 0.5);
	return [...samples].map(([mode, values]) => {
		const median = quantile(values, 0.5);
		return {
			content,
			scenario,
			mode,
			median,
			p90: quantile(values, 0.9),
			ratio: median / base,
			samples: values.length
		};
	});
}

export const formatRatio = (ratio: number): string =>
	`${ratio.toFixed(ratio >= 10 ? 0 : ratio >= 0.95 ? 1 : 2)}x`;
