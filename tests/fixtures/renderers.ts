import { createStaticRenderer } from '../../src/lib/index.ts';
import {
	editorExtensions,
	editorWithChips,
	editorWithSameMarkup,
	interactiveExtensions,
	titleExtensions
} from './extensions.ts';

/** Two surfaces that render the same JSON differently. */
export const surfaces = {
	title: createStaticRenderer({ extensions: titleExtensions, as: 'h1', class: 'title' }),
	body: createStaticRenderer({ extensions: interactiveExtensions, class: 'prose' })
};

/** The same extensions rendered as one HTML string, and with mentions mounted as components. */
export const asHtml = createStaticRenderer({ extensions: editorExtensions });
export const asElements = createStaticRenderer({ extensions: editorWithChips });
export const asPlainElements = createStaticRenderer({ extensions: editorWithSameMarkup });
