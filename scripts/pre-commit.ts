import { execFileSync } from 'node:child_process';

const git = (...args: string[]): string[] =>
	execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);

function biome(files: string[], ...flags: string[]): void {
	if (files.length === 0) return;
	const options = [
		'--no-errors-on-unmatched',
		'--files-ignore-unknown=true',
		'--error-on-warnings'
	];
	execFileSync('pnpm', ['exec', 'biome', 'check', ...flags, ...options, ...files], {
		stdio: 'inherit'
	});
}

const staged = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z');
const edited = new Set(git('diff', '--name-only', '-z'));

try {
	const whole = staged.filter((file) => !edited.has(file));
	biome(whole, '--write');
	if (whole.length > 0) git('add', '--', ...whole);
	// Rewriting and re-adding a partly staged file would commit the unstaged part too.
	biome(staged.filter((file) => edited.has(file)));
} catch {
	console.error('\nCommit stopped: fix the lint problems above, then stage the files again.');
	process.exit(1);
}
