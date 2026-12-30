# Security

## Reporting a problem

Please don't open a public issue. [Report it privately](https://github.com/Heal-Bot/svelte-tiptap-static/security/advisories/new) instead, with the document and extensions that trigger it.

I maintain this on my own, so I can't promise a response time, but I'll look at security reports first.

## Supported versions

Only the latest release gets fixes.

## What counts

A saved document should never be able to run code on your page. If one can, and your extensions and components are safe, that's a bug here. For example:

- Text or an attribute that isn't escaped
- An `on…` or `srcdoc` attribute that gets through
- A component that gets a URL in `attrs.href` after the extension's `renderHTML` blocked it

Your own components are up to you. URLs in other attributes aren't checked, so [check them yourself](README.md#links).

Problems in Tiptap or Svelte should go to those projects.
