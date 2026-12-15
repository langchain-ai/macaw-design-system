import { useSyncExternalStore, type ReactNode } from 'react';

import { Node } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import type { ReactNodeViewProps } from '@tiptap/react';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';

/** A run of `value` shown as an atomic chip. */
export interface ChatComposerInputToken {
  kind: string;
  /** The exact text of the token in `value`. */
  source: string;
  /**
   * The rule's pattern run against `source` alone, with its capture groups.
   * When the pattern only matches in context, this is `source` with no groups.
   */
  match: RegExpExecArray;
}

export interface ChatComposerInputTokenRule {
  kind: string;
  /** Finds this kind of token in `value`. Each match becomes one chip. */
  match: RegExp;
  render: (token: ChatComposerInputToken) => ReactNode;
}

export type PlainTextSegment =
  | { type: 'text'; text: string }
  | { type: 'token'; kind: string; source: string };

function globalPattern(pattern: RegExp) {
  return new RegExp(
    pattern.source,
    pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
  );
}

/** Splits text into plain runs and the earliest non-overlapping token matches. */
export function tokenizePlainText(
  text: string,
  rules: readonly ChatComposerInputTokenRule[]
): PlainTextSegment[] {
  if (!rules.length || !text) return text ? [{ type: 'text', text }] : [];
  const patterns = rules.map((rule) => globalPattern(rule.match));
  const segments: PlainTextSegment[] = [];
  let index = 0;
  while (index < text.length) {
    let best: { kind: string; match: RegExpExecArray } | null = null;
    patterns.forEach((pattern, ruleIndex) => {
      pattern.lastIndex = index;
      let match = pattern.exec(text);
      while (match && match[0] === '') {
        pattern.lastIndex = match.index + 1;
        match = pattern.exec(text);
      }
      if (match && (!best || match.index < best.match.index)) {
        best = { kind: rules[ruleIndex].kind, match };
      }
    });
    if (!best) break;
    const { kind, match } = best as { kind: string; match: RegExpExecArray };
    if (match.index > index) {
      segments.push({ type: 'text', text: text.slice(index, match.index) });
    }
    segments.push({ type: 'token', kind, source: match[0] });
    index = match.index + match[0].length;
  }
  if (index < text.length) {
    segments.push({ type: 'text', text: text.slice(index) });
  }
  return segments;
}

function matchToken(
  rules: readonly ChatComposerInputTokenRule[],
  kind: string,
  source: string
) {
  const rule = rules.find((candidate) => candidate.kind === kind);
  if (!rule) return null;
  const match = globalPattern(rule.match).exec(source);
  if (match && match.index === 0 && match[0] === source) return { rule, match };
  const whole = Object.assign([source], {
    index: 0,
    input: source,
    groups: undefined,
  }) as RegExpExecArray;
  return { rule, match: whole };
}

/** Lets chips re-render when the host passes new rules for the same draft. */
export class ChatComposerTokenRules {
  private listeners = new Set<() => void>();

  constructor(public current: readonly ChatComposerInputTokenRule[]) {}

  set(rules: readonly ChatComposerInputTokenRule[]) {
    this.current = rules;
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}

function TokenView({ node, extension }: ReactNodeViewProps) {
  const kind = String(node.attrs.kind);
  const source = String(node.attrs.source);
  const { rules } = extension.options as TokenOptions;
  const current = useSyncExternalStore(rules.subscribe, () => rules.current);
  const found = matchToken(current, kind, source);
  return (
    <NodeViewWrapper
      as="span"
      contentEditable={false}
      data-token-kind={kind}
      className="inline-block max-w-full align-text-bottom leading-none"
    >
      {found ? found.rule.render({ kind, source, match: found.match }) : source}
    </NodeViewWrapper>
  );
}

interface TokenOptions {
  rules: ChatComposerTokenRules;
}

export const ChatComposerTokenNode = Node.create<TokenOptions>({
  name: 'composerToken',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,
  addOptions() {
    return { rules: new ChatComposerTokenRules([]) };
  },
  addAttributes() {
    return { kind: { default: '' }, source: { default: '' } };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-token-kind]',
        getAttrs: (element) => ({
          kind: element.getAttribute('data-token-kind') ?? '',
          source: element.textContent ?? '',
        }),
      },
    ];
  },
  renderHTML({ node }) {
    return [
      'span',
      { 'data-token-kind': node.attrs.kind },
      String(node.attrs.source),
    ];
  },
  renderText({ node }) {
    return String(node.attrs.source);
  },
  addKeyboardShortcuts() {
    const removeAdjacent =
      (side: 'before' | 'after') =>
      ({ editor }: { editor: { state: EditorState; view: EditorView } }) => {
        const { selection, tr } = editor.state;
        if (!selection.empty) return false;
        const $pos = selection.$from;
        const node = side === 'before' ? $pos.nodeBefore : $pos.nodeAfter;
        if (node?.type.name !== this.name) return false;
        const from = side === 'before' ? $pos.pos - node.nodeSize : $pos.pos;
        editor.view.dispatch(tr.delete(from, from + node.nodeSize));
        return true;
      };
    return {
      Backspace: removeAdjacent('before'),
      Delete: removeAdjacent('after'),
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(TokenView);
  },
});
