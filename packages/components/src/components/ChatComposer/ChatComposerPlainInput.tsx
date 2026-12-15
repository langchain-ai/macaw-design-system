import { useImperativeHandle, useRef } from 'react';

import { isComposingKey, useChatComposerContext } from './ChatComposerContext';
import type { ChatComposerInputProps } from './ChatComposerInput';
import { ChatComposerTextarea } from './ChatComposerTextarea';

interface ChatComposerPlainInputProps extends ChatComposerInputProps {
  minHeight: number;
  maxHeight: number;
}

/** Keeps the composer usable with plain Markdown text when the rich editor fails. */
export function ChatComposerPlainInput({
  ref,
  format = 'markdown',
  tokenRules: _tokenRules,
  triggers: _triggers,
  onTriggerChange: _onTriggerChange,
  suggestions: _suggestions,
  suggestionsEmptyText: _suggestionsEmptyText,
  suggestionsLabel: _suggestionsLabel,
  onSuggestionSelect: _onSuggestionSelect,
  onChange,
  onKeyDown,
  onKeyUp,
  ...props
}: ChatComposerPlainInputProps) {
  const composer = useChatComposerContext();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editable =
    !composer.disabled && !props.disabled && !(props.readOnly ?? false);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        if (editable) textareaRef.current?.focus();
      },
      getSelection: () => {
        const textarea = textareaRef.current;
        if (format !== 'plain' || !textarea) return null;
        return { start: textarea.selectionStart, end: textarea.selectionEnd };
      },
      setSelection: (start, end = start) => {
        const textarea = textareaRef.current;
        if (format !== 'plain' || !textarea || !editable) return;
        textarea.focus();
        textarea.setSelectionRange(start, end);
      },
      replaceRange: (start, end, text) => {
        const textarea = textareaRef.current;
        if (format !== 'plain' || !textarea || !editable) return;
        const current = textarea.value;
        const from = Math.min(start, current.length);
        const to = Math.max(from, Math.min(end, current.length));
        const inserted = text.replace(/\r\n?/g, '\n');
        const caret = from + inserted.length;
        onChange(current.slice(0, from) + inserted + current.slice(to));
        textarea.focus();
        // The controlled value lands on the next render.
        requestAnimationFrame(() => textarea.setSelectionRange(caret, caret));
      },
    }),
    [editable, format, onChange]
  );

  return (
    <ChatComposerTextarea
      {...props}
      ref={textareaRef}
      onChange={onChange}
      onKeyDown={(event) => {
        if (!onKeyDown || isComposingKey(event.nativeEvent)) return;
        onKeyDown(event.nativeEvent);
        // React's event does not see preventDefault() called on the native one.
        if (event.nativeEvent.defaultPrevented) event.preventDefault();
      }}
      onKeyUp={(event) => {
        if (!isComposingKey(event.nativeEvent)) onKeyUp?.(event.nativeEvent);
      }}
    />
  );
}
