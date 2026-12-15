import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';

import { Markdown, type MarkdownStorage } from 'tiptap-markdown';

import { Extension, type Editor } from '@tiptap/core';
import Placeholder from '@tiptap/extension-placeholder';
import { TextSelection } from '@tiptap/pm/state';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

import {
  ChatComposerCodeBlock,
  COMPOSER_CODE_FENCE,
} from './ChatComposerCodeBlock';
import { isComposerSubmitKey, isComposingKey } from './ChatComposerContext';
import {
  offsetOfPos,
  posOfOffset,
  plainTextOfDoc,
  plainTextSlice,
  plainTextToDoc,
} from './chatComposerPlainText';
import {
  ChatComposerTokenNode,
  ChatComposerTokenRules,
  type ChatComposerInputTokenRule,
} from './ChatComposerToken';

export type ChatComposerInputFormat = 'markdown' | 'plain';

// ProseMirror's own fallback replays the Enter after 200ms.
const IOS_ENTER_REPLAY_MS = 500;

declare module '@tiptap/core' {
  interface Storage {
    markdown: MarkdownStorage;
  }
}

// tiptap-markdown writes any table that is not a simple grid as the literal
// "[table]", so the editor has no table nodes. Pipe rows stay plain text so
// drafts, host values, and pasted tables keep their content.
const PlainTextTables = Extension.create({
  name: 'composerPlainTextTables',
  addStorage() {
    return {
      markdown: {
        parse: {
          setup(markdownit: { disable: (rule: string) => unknown }) {
            markdownit.disable('table');
          },
        },
      },
    };
  },
});

interface UseChatComposerEditorOptions {
  value: string;
  format?: ChatComposerInputFormat;
  tokenRules?: readonly ChatComposerInputTokenRule[];
  onChange: (md: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  editable?: boolean;
  autofocus?: boolean;
  editorClassName?: string;
  editorAttributes?: Record<string, string>;
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
}

const NO_TOKEN_RULES: readonly ChatComposerInputTokenRule[] = [];

export function useChatComposerEditor({
  value,
  format = 'markdown',
  tokenRules = NO_TOKEN_RULES,
  onChange,
  onSubmit,
  placeholder = '',
  editable = true,
  autofocus = false,
  editorClassName,
  editorAttributes,
  onKeyDown,
  onKeyUp,
}: UseChatComposerEditorOptions): { editor: Editor | null } {
  'use no memo';

  const valueRef = useRef(value);
  const lastShiftEnterAt = useRef(-Infinity);
  const draggingInside = useRef(false);
  const pastingTableText = useRef(false);
  const placeholderRef = useRef(placeholder);
  const tokenRulesRef = useRef(tokenRules);
  const [ruleStore] = useState(() => new ChatComposerTokenRules(tokenRules));
  const [editRevision, reconcileEdit] = useReducer(
    (revision: number) => revision + 1,
    0
  );
  const editor = useEditor({
    extensions:
      format === 'plain'
        ? [
            StarterKit.configure({
              blockquote: false,
              bold: false,
              bulletList: false,
              code: false,
              codeBlock: false,
              heading: false,
              horizontalRule: false,
              italic: false,
              link: false,
              listItem: false,
              listKeymap: false,
              orderedList: false,
              strike: false,
              trailingNode: false,
              underline: false,
            }),
            Placeholder.configure({
              placeholder: () => placeholderRef.current,
            }),
            ChatComposerTokenNode.configure({ rules: ruleStore }),
          ]
        : [
            StarterKit.configure({
              codeBlock: false,
              // Links keep their URL in the draft but never navigate from the editor.
              link: { openOnClick: false, autolink: false, linkOnPaste: false },
              // Markdown has no underline, and pasted links carry it as an inline
              // style that would continue into the text typed after them.
              underline: false,
            }),
            PlainTextTables,
            Markdown.configure({
              html: false,
              // A single newline in a host value would otherwise collapse to a
              // space the first time the draft is edited.
              breaks: true,
              transformPastedText: true,
            }),
            Placeholder.configure({
              placeholder: () => placeholderRef.current,
            }),
            ChatComposerCodeBlock,
          ],
    content: format === 'plain' ? plainTextToDoc(value, tokenRules) : value,
    editorProps: {
      attributes: { class: editorClassName ?? '', ...editorAttributes },
      handlePaste: (view, event) => {
        if (format === 'plain') {
          const text = event.clipboardData?.getData('text/plain');
          if (!text) return false;
          view.dispatch(
            view.state.tr
              .replaceSelection(
                plainTextSlice(view.state.schema, text, tokenRulesRef.current)
              )
              .scrollIntoView()
          );
          return true;
        }
        if (pastingTableText.current) return false;
        const html = event.clipboardData?.getData('text/html') ?? '';
        const text = event.clipboardData?.getData('text/plain');
        // Without table nodes, pasted HTML cells run together. Spreadsheets and
        // browsers also copy the table as text with tabs and line breaks.
        if (!text || !/<table[\s>]/i.test(html)) return false;
        // pasteText reruns this handler with the same event.
        pastingTableText.current = true;
        try {
          view.pasteText(text, event);
        } finally {
          pastingTableText.current = false;
        }
        return true;
      },
      handleDrop: (view, event) => {
        const text = event.dataTransfer?.getData('text/plain');
        if (format !== 'plain' || draggingInside.current || !text) return false;
        if (event.dataTransfer?.files.length) return false;
        const at = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        if (!at) return false;
        event.preventDefault();
        const tr = view.state.tr;
        tr.setSelection(TextSelection.create(tr.doc, at.pos));
        view.dispatch(
          tr
            .replaceSelection(
              plainTextSlice(view.state.schema, text, tokenRulesRef.current)
            )
            .scrollIntoView()
        );
        view.focus();
        return true;
      },
      handleDOMEvents: {
        dragstart: () => {
          draggingInside.current = true;
          return false;
        },
        dragend: () => {
          draggingInside.current = false;
          return false;
        },
        keydown: (_view, event) => {
          if (event.key === 'Enter' && event.shiftKey) {
            lastShiftEnterAt.current = event.timeStamp;
          }
          return false;
        },
        keyup: (view, event) => {
          if (!view.composing && !isComposingKey(event)) onKeyUp?.(event);
          return false;
        },
      },
      handleKeyDown: (view, event) => {
        // On iOS, ProseMirror replays Enter as a plain Event without
        // modifiers, including Shift+Enter, so restore the Shift.
        if (
          !((event as Event) instanceof KeyboardEvent) &&
          event.key === 'Enter' &&
          !event.shiftKey &&
          event.timeStamp - lastShiftEnterAt.current < IOS_ENTER_REPLAY_MS
        ) {
          lastShiftEnterAt.current = -Infinity;
          const shiftEnter = new KeyboardEvent('keydown', {
            key: 'Enter',
            shiftKey: true,
            cancelable: true,
          });
          return (
            view.someProp('handleKeyDown', (handle) =>
              handle(view, shiftEnter)
            ) ?? false
          );
        }
        if (onKeyDown && !view.composing && !isComposingKey(event)) {
          onKeyDown(event);
          if (event.defaultPrevented) return true;
        }
        if (!onSubmit || !editable || view.composing || event.key !== 'Enter') {
          return false;
        }
        const { $from, empty } = view.state.selection;
        let multiline =
          format === 'markdown' &&
          empty &&
          $from.parent.type.name === 'paragraph' &&
          $from.parentOffset === $from.parent.content.size &&
          COMPOSER_CODE_FENCE.test($from.parent.textContent);
        for (let depth = $from.depth; depth > 0; depth--) {
          if (
            ['codeBlock', 'listItem', 'blockquote'].includes(
              $from.node(depth).type.name
            )
          ) {
            multiline = true;
            break;
          }
        }
        if (!isComposerSubmitKey(event, multiline)) return false;
        event.preventDefault();
        onSubmit();
        return true;
      },
    },
    editable,
    autofocus,
    onUpdate: ({ editor }) => {
      const nextValue =
        format === 'plain'
          ? plainTextOfDoc(editor.state.doc)
          : editor.storage.markdown.getMarkdown();
      valueRef.current = nextValue;
      onChange(nextValue);
      // Reconcile even when the parent rejects the edit and keeps the same value.
      reconcileEdit();
    },
  });

  // Token chips are React node views, which mount with flushSync and so must
  // not be created during a React commit. The draft is set as plain text first,
  // which has the same offsets, and chips replace their source a moment later.
  const showTokens = () => {
    if (!editor || editor.isDestroyed || format !== 'plain') return;
    const { state } = editor;
    const next = state.schema.nodeFromJSON(
      plainTextToDoc(valueRef.current, tokenRulesRef.current)
    );
    if (next.eq(state.doc)) return;
    const start = offsetOfPos(state.doc, state.selection.from);
    const end = offsetOfPos(state.doc, state.selection.to);
    const tr = state.tr
      .replaceWith(0, state.doc.content.size, next.content)
      .setMeta('addToHistory', false)
      .setMeta('preventUpdate', true);
    tr.setSelection(
      TextSelection.create(
        tr.doc,
        posOfOffset(tr.doc, start),
        posOfOffset(tr.doc, end)
      )
    );
    editor.view.dispatch(tr);
  };

  // A layout effect, so ref calls from the host's layout effects in the same
  // commit see the new value.
  useLayoutEffect(() => {
    if (!editor || valueRef.current === value) return;
    valueRef.current = value;
    if (format !== 'plain') {
      editor.commands.setContent(value, { emitUpdate: false });
      return;
    }
    editor.commands.setContent(plainTextToDoc(value), { emitUpdate: false });
    if (tokenRulesRef.current.length) queueMicrotask(showTokens);
  }, [value, editor, editRevision, format]);

  useEffect(() => {
    if (!editor || tokenRulesRef.current === tokenRules) return;
    tokenRulesRef.current = tokenRules;
    ruleStore.set(tokenRules);
    queueMicrotask(showTokens);
  }, [tokenRules, editor, format]);

  useEffect(() => {
    if (!editor || placeholderRef.current === placeholder) return;
    placeholderRef.current = placeholder;
    // Placeholder decorations only recompute on a transaction.
    editor.view.dispatch(editor.state.tr);
  }, [placeholder, editor]);

  useEffect(() => {
    if (!editor || editor.isEditable === editable) return;
    editor.setEditable(editable, false);
  }, [editable, editor]);

  return { editor };
}
