import type { ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Text } from '../Text';
import type { RichTextEditorVariant } from './types';

export interface RichTextEditorFieldIds {
  inputId: string;
  labelId: string;
  hintId: string;
}

export function getRichTextEditorFieldIds(id: string): RichTextEditorFieldIds {
  return { inputId: id, labelId: `${id}-label`, hintId: `${id}-hint` };
}

export function getDescribedBy(
  ids: RichTextEditorFieldIds,
  hintText: string | undefined,
  ariaDescribedBy: string | undefined
) {
  return (
    [hintText ? ids.hintId : undefined, ariaDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined
  );
}

/** Label, field surface, and hint shared by the editor and its fallback. */
export function RichTextEditorField({
  ids,
  variant,
  label,
  hintText,
  isError,
  required,
  disabled,
  className,
  onLabelClick,
  children,
}: {
  ids: RichTextEditorFieldIds;
  variant: RichTextEditorVariant;
  label?: ReactNode;
  hintText?: string;
  isError: boolean;
  required: boolean;
  disabled: boolean;
  className?: string;
  onLabelClick?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex w-full min-w-0 flex-col', className)}>
      {label && (
        <Text
          as="label"
          id={ids.labelId}
          htmlFor={ids.inputId}
          variant="sm"
          className={cn(
            'mb-space-1 block font-medium text-primary',
            disabled && 'text-disabled'
          )}
          onClick={onLabelClick}
        >
          {label}
          {required && (
            <span aria-hidden className="ml-space-1 text-error-secondary">
              *
            </span>
          )}
        </Text>
      )}
      <div
        className={cn(
          'min-w-0',
          variant === 'outlined' && [
            'rounded-md border bg-input px-space-3 py-space-2',
            'transition-[border-color,box-shadow,background-color]',
            'focus-within:outline-hidden',
            !disabled &&
              !isError &&
              'border-input [&:hover:not(:focus-within)]:border-input-hover focus-within:border-focus focus-within:shadow-[0_0_0_1px_var(--border-focus)]',
            !disabled &&
              isError &&
              'border-error-strong focus-within:shadow-[0_0_0_1px_var(--border-error-strong)]',
            disabled && 'cursor-not-allowed border-muted bg-input-disabled',
          ]
        )}
      >
        {children}
      </div>
      {hintText && (
        <Text
          id={ids.hintId}
          variant="xs"
          className={cn(
            'mt-space-1',
            isError ? 'text-error-secondary' : 'text-tertiary'
          )}
        >
          {hintText}
        </Text>
      )}
    </div>
  );
}
