import { lazy, Suspense } from 'react';

import { cn } from '../../utils/cn';
import { ErrorBoundary } from '../ErrorBoundary';
import { Skeleton } from '../Skeleton';
import { RichTextEditorPlainInput } from './RichTextEditorPlainInput';
import type { RichTextEditorProps } from './types';

const RichTextEditorContent = lazy(() =>
  import('./RichTextEditorContent').then((module) => ({
    default: module.RichTextEditorContent,
  }))
);

/**
 * Markdown editor with formatting shortcuts, links, lists, code blocks, and a
 * selection menu. The editor loads lazily and falls back to a plain textarea.
 */
export function RichTextEditor({
  variant = 'outlined',
  minHeight = 80,
  maxHeight = 320,
  ...props
}: RichTextEditorProps) {
  const sized = { ...props, variant, minHeight, maxHeight };
  return (
    // A failed editor load or render falls back to plain text so the content
    // can still be written. React caches a rejected lazy import, so a retry
    // would not reload it; the fallback stays until the page reloads.
    <ErrorBoundary fallback={() => <RichTextEditorPlainInput {...sized} />}>
      <Suspense
        fallback={
          <div
            className={cn(
              'flex flex-col justify-center overflow-hidden px-space-1',
              variant === 'outlined' &&
                'rounded-md border border-input px-space-3',
              props.className
            )}
            style={{ minHeight, maxHeight }}
            role="status"
            aria-label="Loading editor"
          >
            <Skeleton className="w-2/3" />
          </div>
        }
      >
        <RichTextEditorContent {...sized} />
      </Suspense>
    </ErrorBoundary>
  );
}
