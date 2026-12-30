# AGENTS.md

Renders Tiptap 3 JSON in Svelte 5 without the Tiptap editor. `README.md` and `docs/` cover usage.

## Layout

- `src/lib/`: the library. Only what `index.ts` exports is public.
  - `createStaticRenderer.ts` sets up a renderer.
  - `render/` turns a document into parts, which are HTML strings, elements and components.
  - `components/` mounts the parts.
- `tests/unit/` runs in Node, and `tests/browser/` in Chromium.
- `tests/compat/` pins the oldest Tiptap version we support.
- `tests/fixtures/` is shared by the tests, `bench/` and `example/`.
- `example/` is the page `pnpm dev` opens.

## Rendering

- Match the Tiptap editor's output. If it drops or ignores something, so do we.
- Only extensions with a `staticComponent`, and the elements around them, become Svelte parts. Everything else stays an HTML string, joined with its neighbors.
- Escape all text and attribute values. `{@html}` only gets strings built in `src/lib`.
- If an extension's `renderHTML` blocks a URL, its component gets an empty `attrs.href`. Don't add URL rules of our own.
- Don't add whitespace in templates. The Tiptap editor's `white-space: break-spaces` makes it visible.
- Don't add runtime dependencies. React and `@tiptap/static-renderer` are for tests and benchmarks only.

## Code

- Check untyped data once, where it comes in, and return a typed value. `parseSpec` does this for `renderHTML` output.
- In `src/lib`, fix type errors instead of hiding them with a cast or `any`.
- Use interfaces for object shapes and type aliases for unions. Let small helpers infer their return types.
- Take an options object for three or more inputs, except in internal functions that run on every render.
- Throw with `fail`, and say how to fix the problem.
- Comment only to explain why.
- Don't write fallbacks for cases nobody has hit.

## Checks

- Run `pnpm check` before handing off. For a quick check, run `pnpm test --project unit`.
- Run `pnpm test:compat` too if you changed how we use Tiptap.
- Add a test that fails without your change. Put hydration, layout and comparisons with the Tiptap editor in `tests/browser/`.
- If you changed rendering, run `pnpm bench` before and after. It overwrites `bench/results.json`, so restore that file unless you're updating the README's numbers too.
- Update `README.md` and `docs/` when public behavior changes.

## Git

Don't commit, push or publish unless asked.
