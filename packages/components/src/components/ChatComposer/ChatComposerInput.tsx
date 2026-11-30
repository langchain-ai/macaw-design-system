import { useImperativeHandle, useRef, type Ref } from 'react';

import { RichTextEditor } from '../RichTextEditor/RichTextEditor';
import type { RichTextEditorHandle } from '../RichTextEditor/types';
import {
  isComposerSubmitKey,
  useChatComposerContext,
} from './ChatComposerContext';

export interface ChatComposerInputHandle {
  focus: () => void;
}

export interface ChatComposerInputProps {
  ref?: Ref<ChatComposerInputHandle>;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoFocus?: boolean;
  minHeight?: number;
  maxHeight?: number;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

/** The composer's message field: a plain `RichTextEditor` that sends on Enter. */
export function ChatComposerInput({
  ref,
  placeholder = 'Write a message…',
  disabled = false,
  readOnly = false,
  minHeight = 40,
  maxHeight = 240,
  'aria-label': ariaLabel = 'Message',
  ...props
}: ChatComposerInputProps) {
  const composer = useChatComposerContext();
  const editorRef = useRef<RichTextEditorHandle>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      editorRef.current?.focus('end');
    },
  }));

  useImperativeHandle(
    composer.inputFocusRef,
    () => () => editorRef.current?.focus('preserve') ?? false
  );

  return (
    <RichTextEditor
      {...props}
      ref={editorRef}
      variant="plain"
      placeholder={placeholder}
      disabled={composer.disabled || disabled}
      readOnly={readOnly}
      minHeight={minHeight}
      maxHeight={maxHeight}
      aria-label={ariaLabel}
      onKeyDown={(event, { multiline }) => {
        if (!composer.submit || !isComposerSubmitKey(event, multiline)) {
          return false;
        }
        event.preventDefault();
        composer.submit();
        return true;
      }}
    />
  );
}
