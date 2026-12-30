/** Svelte leaves hydration comments in server output. */
export const stripComments = (html: string) => html.replace(/<!--.*?-->/g, '');
