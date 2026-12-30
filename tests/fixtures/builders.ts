import type { JSONContent } from '@tiptap/core';

type Marks = NonNullable<JSONContent['marks']>;

export const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content });
export const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', content });
export const text = (value: string, ...marks: Marks): JSONContent =>
	marks.length ? { type: 'text', text: value, marks } : { type: 'text', text: value };
export const mention = (id: string): JSONContent => ({ type: 'mention', attrs: { id } });
