import type { JSONContent } from '@tiptap/core';
import { Node, type Schema } from '@tiptap/pm/model';
import { fail } from '../errors.js';

const hasType = (value: unknown): value is { type: string } & Record<string, unknown> =>
	typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';

/** Runs only after ProseMirror has rejected a document, to say what is wrong and where. */
function findProblem(value: unknown, schema: Schema, path = 'content'): string | undefined {
	if (!hasType(value)) return `Expected an object with a "type" at ${path}.`;
	const { type, text, marks = [], content = [] } = value;
	if (!Object.hasOwn(schema.nodes, type)) {
		return `Unknown node "${type}" at ${path}. Add its extension to this renderer.`;
	}
	if (type === 'text' && !text)
		return `Empty text node at ${path}. ProseMirror does not allow them.`;

	if (!Array.isArray(marks)) return `Expected a list at ${path}.marks.`;
	for (const [index, mark] of marks.entries()) {
		if (!hasType(mark)) return `Expected an object with a "type" at ${path}.marks[${index}].`;
		if (!Object.hasOwn(schema.marks, mark.type)) {
			return `Unknown mark "${mark.type}" at ${path}. Add its extension to this renderer.`;
		}
	}

	if (!Array.isArray(content)) return `Expected a list at ${path}.content.`;
	for (const [index, child] of content.entries()) {
		const problem = findProblem(child, schema, `${path}.content[${index}]`);
		if (problem) return problem;
	}
	return undefined;
}

export function parseDocument(content: JSONContent, schema: Schema): Node {
	try {
		return Node.fromJSON(schema, content);
	} catch (error) {
		if (typeof content === 'string') {
			fail(
				'content is a string, not Tiptap JSON. Use JSON.parse for stored JSON, or generateJSON from "@tiptap/html" for HTML.',
				error
			);
		}
		const reason = error instanceof Error ? error.message : String(error);
		fail(findProblem(content, schema) ?? `Invalid document: ${reason}`, error);
	}
}
