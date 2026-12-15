import {
  getTextBetween,
  getTextSerializersFromSchema,
  type JSONContent,
} from '@tiptap/core';
import {
  Fragment,
  Slice,
  type Node as ProseMirrorNode,
  type Schema,
} from '@tiptap/pm/model';

import {
  tokenizePlainText,
  type ChatComposerInputTokenRule,
} from './ChatComposerToken';

export const PLAIN_TEXT_BLOCK_SEPARATOR = '\n';

function lineContent(
  text: string,
  rules: readonly ChatComposerInputTokenRule[]
): JSONContent[] {
  return text.split('\n').flatMap((line, index) => {
    const parts: JSONContent[] = index > 0 ? [{ type: 'hardBreak' }] : [];
    for (const segment of tokenizePlainText(line, rules)) {
      parts.push(
        segment.type === 'text'
          ? { type: 'text', text: segment.text }
          : {
              type: 'composerToken',
              attrs: { kind: segment.kind, source: segment.source },
            }
      );
    }
    return parts;
  });
}

/** One paragraph with a hard break per newline, so Shift+Enter and set values match. */
export function plainTextToDoc(
  text: string,
  rules: readonly ChatComposerInputTokenRule[] = []
): JSONContent {
  const content = lineContent(text, rules);
  return {
    type: 'doc',
    content: [
      content.length ? { type: 'paragraph', content } : { type: 'paragraph' },
    ],
  };
}

export function plainTextSlice(
  schema: Schema,
  text: string,
  rules: readonly ChatComposerInputTokenRule[] = []
): Slice {
  const nodes = text.split(/\r\n?|\n/).flatMap((line, index) => {
    const parts: ProseMirrorNode[] =
      index > 0 ? [schema.nodes.hardBreak.create()] : [];
    for (const segment of tokenizePlainText(line, rules)) {
      parts.push(
        segment.type === 'text'
          ? schema.text(segment.text)
          : schema.nodes.composerToken.create({
              kind: segment.kind,
              source: segment.source,
            })
      );
    }
    return parts;
  });
  return new Slice(Fragment.fromArray(nodes), 0, 0);
}

export function plainTextOfDoc(doc: ProseMirrorNode): string {
  return getTextBetween(
    doc,
    { from: 0, to: doc.content.size },
    {
      blockSeparator: PLAIN_TEXT_BLOCK_SEPARATOR,
      textSerializers: getTextSerializersFromSchema(doc.type.schema),
    }
  );
}

export function offsetOfPos(doc: ProseMirrorNode, pos: number): number {
  return getTextBetween(
    doc,
    { from: 0, to: Math.max(0, Math.min(pos, doc.content.size)) },
    {
      blockSeparator: PLAIN_TEXT_BLOCK_SEPARATOR,
      textSerializers: getTextSerializersFromSchema(doc.type.schema),
    }
  ).length;
}

/** The first text position whose preceding text is at least `offset` characters long. */
export function posOfOffset(doc: ProseMirrorNode, offset: number): number {
  let low = 1;
  let high = Math.max(1, doc.content.size - 1);
  if (offset <= 0) return low;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (offsetOfPos(doc, mid) >= offset) high = mid;
    else low = mid + 1;
  }
  return low;
}

/** An unfinished trigger word, such as `@rea`, that ends at the caret. */
export interface ChatComposerInputTrigger {
  char: string;
  query: string;
  /** Offset of the trigger character in `value`. */
  start: number;
  /** Offset just past the trigger word, which can extend beyond the caret. */
  end: number;
}

const WHITESPACE = /\s/;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]/;

/**
 * Finds the trigger word before an empty selection. The word starts at the
 * beginning of a line or after whitespace, and may not contain a token chip.
 */
export function findTrigger(
  doc: ProseMirrorNode,
  selection: { from: number; to: number; empty: boolean },
  chars: readonly string[]
): ChatComposerInputTrigger | null {
  if (!chars.length || !selection.empty) return null;
  const text = plainTextOfDoc(doc);
  const caret = offsetOfPos(doc, selection.from);
  let start = caret;
  while (start > 0 && !WHITESPACE.test(text[start - 1] ?? '')) start -= 1;
  const char = text[start];
  if (start === caret || !char || !chars.includes(char)) return null;
  let containsToken = false;
  doc.nodesBetween(posOfOffset(doc, start), selection.from, (node) => {
    if (node.type.name === 'composerToken') containsToken = true;
  });
  if (containsToken) return null;
  let end = caret;
  while (end < text.length && !WHITESPACE.test(text[end] ?? '')) end += 1;
  while (end > caret && TRAILING_PUNCTUATION.test(text[end - 1] ?? ''))
    end -= 1;
  doc.nodesBetween(selection.from, posOfOffset(doc, end), (node, pos) => {
    if (node.type.name === 'composerToken') {
      end = Math.min(end, offsetOfPos(doc, pos));
    }
  });
  return { char, query: text.slice(start + 1, caret), start, end };
}
