# AGENTS.md

Renders Tiptap 3 JSON in Svelte 5 without an editor. The library is `src/lib`; only what `index.ts` exports is public. `README.md` covers usage, and `docs/` holds longer guides.

## Layout

- `src/lib/createStaticRenderer.ts` wires a renderer together. `src/lib/render/` turns a document into parts: `document` parses it, `extensions` calls `renderHTML`, `spec` turns the result into parts, and `html` escapes. `src/lib/components/` mounts the parts.
- `tests/unit/` runs in Node. `tests/browser/` runs in Chromium against the app in `tests/browser/harness/`. `tests/fixtures/` holds shared documents, extensions, renderers and components; the benchmark and example use it too.
- `tests/compat/` pins the oldest Tiptap version the tests cover.

## Rendering rules

- Match what the Tiptap editor outputs. If the editor drops or ignores something, so do we.
- Keep static content as HTML strings, and join neighboring strings. Only nodes and marks whose extension has a `staticComponent`, and the elements around them, become Svelte parts.
- Escape all text and attribute values. `{@html}` may only receive strings built by `src/lib`.
- A component's `attrs.href` must be empty when the extension's own `renderHTML` blocks it. Do not add URL rules of our own.
- Add no whitespace in templates. Under the editor's `white-space: break-spaces` it shows up as blank lines.
- Do not add runtime dependencies, React or `@tiptap/static-renderer` to the package. The last two are for tests and benchmarks only.

## Code

- Check untyped data once, where it enters, and return a typed value. Tiptap types `renderHTML` output as `any`, so `parseSpec` does this. Do not repeat `typeof` or `Array.isArray` checks further in.
- Do not use casts or `any` to silence a type error in `src/lib`. Fix the type instead.
- Use interfaces for object shapes and type aliases for unions. Let TypeScript infer the return types of small helpers.
- Take an options object for three or more inputs, unless the function is internal and on the render path.
- Throw through `fail`, and say how to fix the problem.
- Comment only to explain why. Use blank lines to separate steps, not every statement.
- Do not add fallbacks or compatibility code for cases nobody has hit.

## Checking changes

- Run `pnpm check` before handing off. It needs `pnpm exec playwright install chromium` once.
- While working, `pnpm test --project unit` runs only the tests that need no browser.
- Run `pnpm test:compat` after changing how Tiptap is used.
- Add a test that fails without your change. Use `tests/browser/` for hydration, layout or comparison with the editor.
- After changing rendering code, run `pnpm bench` before and after on the same machine. It overwrites `bench/results.json`, so restore that file unless you are also updating the README's numbers.
- Update `README.md` and `docs/` when public behavior changes.

## Git

- Do not commit, push or publish unless asked.
