import { useEffect, useId, useImperativeHandle, useRef } from 'react';

import { EditorContent } from '@tiptap/react';

import { cn } from '../../utils/cn';
import { RichTextEditorContext } from './RichTextEditorContext';
import {
  getDescribedBy,
  getRichTextEditorFieldIds,
  RichTextEditorField,
} from './RichTextEditorField';
import { RichTextFormattingMenu } from './RichTextFormattingMenu';
import type { RichTextEditorProps } from './types';
import { useRichTextEditor } from './useRichTextEditor';

import styles from './RichTextEditor.module.css';

type RichTextEditorContentProps = RichTextEditorProps &
  Required<Pick<RichTextEditorProps, 'minHeight' | 'maxHeight' | 'variant'>>;

export function RichTextEditorContent({
  ref,
  value,
  onChange,
  placeholder = '',
  disabled = false,
  readOnly = false,
  autoFocus = false,
  variant,
  label,
  hintText,
  isError = false,
  required = false,
  id,
  minHeight,
  maxHeight,
  formattingMenu = true,
  onKeyDown,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: RichTextEditorContentProps) {
  'use no memo';

  const generatedId = useId();
  const ids = getRichTextEditorFieldIds(id ?? generatedId);
  const editable = !disabled && !readOnly;
  const describedBy = getDescribedBy(ids, hintText, ariaDescribedBy);
  const { editor } = useRichTextEditor({
    value,
    onChange,
    onKeyDown,
    placeholder,
    editable,
    autofocus: autoFocus,
    editorClassName: cn(
      styles.editor,
      'min-w-0 break-words text-sm leading-relaxed text-primary outline-hidden',
      variant === 'plain' && 'px-space-1',
      // Read-only text is still the author's content, so only disabled input
      // looks unavailable.
      disabled && 'text-disabled'
    ),
    editorAttributes: {
      id: ids.inputId,
      role: 'textbox',
      style: `min-height: ${minHeight}px`,
      'aria-multiline': 'true',
      'aria-disabled': String(disabled),
      'aria-readonly': String(readOnly),
      ...(label ? { 'aria-labelledby': ids.labelId } : {}),
      ...(ariaLabel ? { 'aria-label': ariaLabel } : {}),
      ...(describedBy ? { 'aria-describedby': describedBy } : {}),
      ...(isError ? { 'aria-invalid': 'true' } : {}),
      ...(required ? { 'aria-required': 'true' } : {}),
    },
  });

  // Until the caret is first placed, ProseMirror's selection sits at the start
  // of the content, so preserved focus starts at the end instead.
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

  const focus = (position: 'start' | 'end' | 'preserve' = 'end') => {
    if (!editable || !editor) return false;
    editor.commands.focus(
      position === 'preserve'
        ? hasFocusedRef.current
          ? null
          : 'end'
        : position
    );
    return true;
  };

  useImperativeHandle(ref, () => ({ focus }), [editor, editable]);

  return (
    <RichTextEditorField
      ids={ids}
      variant={variant}
      label={label}
      hintText={hintText}
      isError={isError}
      required={required}
      disabled={disabled}
      className={className}
      onLabelClick={() => focus('preserve')}
    >
      <div
        className="min-w-0 overflow-y-auto overscroll-contain"
        style={{ maxHeight }}
      >
        <RichTextEditorContext.Provider value={{ editable, onKeyDown }}>
          <EditorContent editor={editor} />
        </RichTextEditorContext.Provider>
        {editor && editable && formattingMenu && (
          <RichTextFormattingMenu editor={editor} />
        )}
      </div>
    </RichTextEditorField>
  );
}
