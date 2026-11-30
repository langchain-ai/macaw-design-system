import { useId, useImperativeHandle, useRef } from 'react';

import { Textarea } from '../Textarea';
import type { RichTextEditorProps } from './types';

type RichTextEditorPlainInputProps = RichTextEditorProps &
  Required<Pick<RichTextEditorProps, 'minHeight' | 'maxHeight' | 'variant'>>;

/** Keeps the field usable with plain Markdown text when the editor fails. */
export function RichTextEditorPlainInput({
  ref,
  value,
  onChange,
  placeholder,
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
  onKeyDown,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: RichTextEditorPlainInputProps) {
  const generatedId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editable = !disabled && !readOnly;

  useImperativeHandle(
    ref,
    () => ({
      focus: (position = 'end') => {
        const textarea = textareaRef.current;
        if (!editable || !textarea) return false;
        textarea.focus();
        if (position === 'start') textarea.setSelectionRange(0, 0);
        if (position === 'end') {
          const end = textarea.value.length;
          textarea.setSelectionRange(end, end);
        }
        return true;
      },
    }),
    [editable]
  );

  return (
    <Textarea
      ref={textareaRef}
      id={id ?? generatedId}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      autoFocus={autoFocus}
      required={required}
      label={label}
      hintText={hintText}
      isError={isError}
      variant={variant === 'plain' ? 'plain' : 'default'}
      rows={1}
      autoResize
      maxHeight={maxHeight}
      className={className}
      style={{ minHeight }}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      onKeyDown={(event) => {
        if (!editable || !onKeyDown) return;
        if (onKeyDown(event.nativeEvent, { multiline: false })) {
          event.preventDefault();
        }
      }}
    />
  );
}
