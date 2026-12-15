import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import { posToDOMRect } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { EditorContent } from '@tiptap/react';

import { cn } from '../../utils/cn';
import {
  ChatComposerInputEditableContext,
  ChatComposerInputKeyHooksContext,
  useChatComposerContext,
} from './ChatComposerContext';
import type { ChatComposerInputProps } from './ChatComposerInput';
import {
  findTrigger,
  offsetOfPos,
  plainTextOfDoc,
  type ChatComposerInputTrigger,
  plainTextSlice,
  posOfOffset,
} from './chatComposerPlainText';
import {
  ChatComposerSuggestions,
  type ChatComposerInputSuggestion,
} from './ChatComposerSuggestions';
import { useChatComposerEditor } from './useChatComposerEditor';

import styles from './ChatComposerRichInput.module.css';

const NO_SUGGESTIONS: readonly ChatComposerInputSuggestion[] = [];

const sameTrigger = (
  a: ChatComposerInputTrigger | null,
  b: ChatComposerInputTrigger | null
) =>
  a === b ||
  (!!a &&
    !!b &&
    a.char === b.char &&
    a.start === b.start &&
    a.end === b.end &&
    a.query === b.query);

interface ChatComposerRichInputProps extends ChatComposerInputProps {
  minHeight: number;
  maxHeight: number;
}

export function ChatComposerRichInput({
  ref,
  value,
  onChange,
  format = 'markdown',
  tokenRules,
  triggers,
  onTriggerChange,
  suggestions = NO_SUGGESTIONS,
  suggestionsEmptyText,
  suggestionsLabel = 'Suggestions',
  onSuggestionSelect,
  onKeyDown,
  onKeyUp,
  placeholder = 'Write a message…',
  disabled = false,
  readOnly = false,
  autoFocus = false,
  minHeight,
  maxHeight,
  className,
  'aria-label': ariaLabel = 'Message',
  'aria-describedby': ariaDescribedBy,
}: ChatComposerRichInputProps) {
  'use no memo';

  const composer = useChatComposerContext();
  const isDisabled = composer.disabled || disabled;
  const editable = !isDisabled && !readOnly;
  const [trigger, setTrigger] = useState<ChatComposerInputTrigger | null>(null);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [activeChoice, setActiveChoice] = useState<{
    key: string | null;
    value: string;
  } | null>(null);
  const [menuIds, setMenuIds] = useState<{ list?: string; active?: string }>(
    {}
  );
  const triggerKey = trigger ? `${trigger.char}:${trigger.start}` : null;
  const activeValue =
    activeChoice?.key === triggerKey ? activeChoice.value : null;
  const setActiveValue = (value: string) =>
    setActiveChoice({ key: triggerKey, value });
  const liveTrigger =
    trigger && editable && triggerKey !== dismissedKey ? trigger : null;
  const enabledSuggestions = suggestions.filter(
    (suggestion) => !suggestion.disabled
  );
  const active =
    enabledSuggestions.find((suggestion) => suggestion.value === activeValue) ??
    enabledSuggestions[0] ??
    null;
  const menuOpen =
    !!liveTrigger &&
    !!onSuggestionSelect &&
    (suggestions.length > 0 || suggestionsEmptyText !== undefined);

  const selectSuggestion = (suggestion: ChatComposerInputSuggestion) => {
    if (!liveTrigger || suggestion.disabled) return;
    setDismissedKey(triggerKey);
    const text = onSuggestionSelect?.(suggestion, liveTrigger);
    if (typeof text === 'string') {
      replaceRange(liveTrigger.start, liveTrigger.end, text);
    }
  };

  const handleMenuKey = (event: KeyboardEvent) => {
    if (!menuOpen) return false;
    if (event.key === 'Escape') {
      setDismissedKey(triggerKey);
      return true;
    }
    if (event.altKey || event.metaKey || event.ctrlKey) return false;
    if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
      if (active) selectSuggestion(active);
      // Enter on an empty menu would otherwise send the draft.
      return !!active || event.key === 'Enter';
    }
    if (active && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const index = enabledSuggestions.indexOf(active);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const count = enabledSuggestions.length;
      setActiveValue(enabledSuggestions[(index + step + count) % count].value);
      return true;
    }
    return false;
  };

  const { editor } = useChatComposerEditor({
    value,
    format,
    ...(tokenRules ? { tokenRules } : {}),
    onChange,
    onKeyDown: (event) => {
      if (handleMenuKey(event)) {
        event.preventDefault();
        return;
      }
      onKeyDown?.(event);
    },
    onKeyUp,
    onSubmit: composer.submit,
    placeholder,
    editable,
    autofocus: autoFocus,
    editorClassName: cn(
      styles.editor,
      'min-w-0 break-words px-space-1 text-sm leading-relaxed text-primary outline-hidden',
      // Read-only text is still the user's message, such as a prefilled draft
      // being typed in, so only disabled input looks unavailable.
      isDisabled && 'text-disabled'
    ),
    editorAttributes: {
      role: 'textbox',
      style: `min-height: ${minHeight}px`,
      'aria-label': ariaLabel,
      'aria-multiline': 'true',
      'aria-disabled': String(isDisabled),
      'aria-readonly': String(readOnly),
      ...(ariaDescribedBy ? { 'aria-describedby': ariaDescribedBy } : {}),
      ...(format === 'plain' && triggers?.length
        ? { 'aria-autocomplete': 'list' }
        : {}),
      ...(menuOpen && menuIds.list ? { 'aria-controls': menuIds.list } : {}),
      ...(menuOpen && menuIds.active
        ? { 'aria-activedescendant': menuIds.active }
        : {}),
    },
  });

  const triggerChars = format === 'plain' ? triggers : undefined;
  useEffect(() => {
    if (!editor || !triggerChars?.length) {
      setTrigger(null);
      return;
    }
    const detect = () => {
      const next = findTrigger(
        editor.state.doc,
        editor.state.selection,
        triggerChars
      );
      setTrigger((current) => (sameTrigger(current, next) ? current : next));
      if (!next) {
        setDismissedKey(null);
        setActiveChoice(null);
      }
    };
    detect();
    editor.on('transaction', detect);
    return () => {
      editor.off('transaction', detect);
    };
  }, [editor, triggerChars]);

  const reportedTrigger = useRef<ChatComposerInputTrigger | null>(null);
  useEffect(() => {
    if (sameTrigger(reportedTrigger.current, liveTrigger)) return;
    reportedTrigger.current = liveTrigger;
    onTriggerChange?.(liveTrigger);
  }, [liveTrigger, onTriggerChange]);

  const replaceRange = useCallback(
    (start: number, end: number, text: string) => {
      if (format !== 'plain' || !editor || !editable) return;
      const { state, view } = editor;
      const length = plainTextOfDoc(state.doc).length;
      const from = posOfOffset(state.doc, Math.min(start, length));
      const to = posOfOffset(state.doc, Math.min(end, length));
      const tr = state.tr.replaceRange(
        from,
        Math.max(from, to),
        plainTextSlice(state.schema, text, tokenRules)
      );
      const caret = posOfOffset(
        tr.doc,
        offsetOfPos(tr.doc, from) + text.replace(/\r\n?/g, '\n').length
      );
      view.dispatch(
        tr.setSelection(TextSelection.create(tr.doc, caret)).scrollIntoView()
      );
      view.focus();
    },
    [editor, editable, format, tokenRules]
  );

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        if (editable) editor?.commands.focus('end');
      },
      getSelection: () => {
        if (format !== 'plain' || !editor) return null;
        const { doc, selection } = editor.state;
        return {
          start: offsetOfPos(doc, selection.from),
          end: offsetOfPos(doc, selection.to),
        };
      },
      setSelection: (start, end = start) => {
        if (format !== 'plain' || !editor || !editable) return;
        const { state, view } = editor;
        view.dispatch(
          state.tr
            .setSelection(
              TextSelection.create(
                state.doc,
                posOfOffset(state.doc, start),
                posOfOffset(state.doc, end)
              )
            )
            .scrollIntoView()
        );
        view.focus();
      },
      replaceRange,
    }),
    [editor, editable, format, replaceRange]
  );

  // Until the user first places the caret, ProseMirror's selection sits at the
  // start of the draft, so composer-level focus starts at the end instead.
  const hasFocusedRef = useRef(false);
  useEffect(() => {
    if (!editor) return;
    const markFocused = () => {
      hasFocusedRef.current = true;
    };
    editor.on('focus', markFocused);
    return () => {
      editor.off('focus', markFocused);
    };
  }, [editor]);

  useImperativeHandle(
    composer.inputFocusRef,
    () => () => {
      if (!editable || !editor) return false;
      editor.commands.focus(hasFocusedRef.current ? null : 'end');
      return true;
    },
    [editor, editable]
  );

  return (
    <div
      className={cn('min-w-0 overflow-y-auto overscroll-contain', className)}
      style={{ maxHeight }}
    >
      <ChatComposerInputEditableContext.Provider value={editable}>
        <ChatComposerInputKeyHooksContext.Provider
          value={{
            ...(onKeyDown ? { onKeyDown } : {}),
            ...(onKeyUp ? { onKeyUp } : {}),
          }}
        >
          <EditorContent editor={editor} />
        </ChatComposerInputKeyHooksContext.Provider>
      </ChatComposerInputEditableContext.Provider>
      {triggerChars?.length && editor ? (
        <ChatComposerSuggestions
          open={menuOpen}
          anchorRect={() => {
            if (!liveTrigger || editor.isDestroyed) return new DOMRect();
            const { doc, selection } = editor.state;
            return posToDOMRect(
              editor.view,
              posOfOffset(doc, liveTrigger.start),
              selection.from
            );
          }}
          label={suggestionsLabel}
          suggestions={suggestions}
          activeValue={active?.value ?? null}
          {...(suggestionsEmptyText !== undefined
            ? { emptyText: suggestionsEmptyText }
            : {})}
          editorElement={editor.view.dom}
          onActiveChange={setActiveValue}
          onIdsChange={(ids) =>
            setMenuIds((current) =>
              current.list === ids.list && current.active === ids.active
                ? current
                : ids
            )
          }
          onSelect={selectSuggestion}
          onDismiss={() => setDismissedKey(triggerKey)}
        />
      ) : null}
    </div>
  );
}
