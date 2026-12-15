import { lazy, Suspense, type Ref } from 'react';

import { cn } from '../../utils/cn';
import { ErrorBoundary } from '../ErrorBoundary';
import { Skeleton } from '../Skeleton';
import { ChatComposerPlainInput } from './ChatComposerPlainInput';
import type { ChatComposerInputTrigger } from './chatComposerPlainText';
import type { ChatComposerInputSuggestion } from './ChatComposerSuggestions';
import type {
  ChatComposerInputToken,
  ChatComposerInputTokenRule,
} from './ChatComposerToken';
import type { ChatComposerInputFormat } from './useChatComposerEditor';

const RichInput = lazy(() =>
  import('./ChatComposerRichInput').then((module) => ({
    default: module.ChatComposerRichInput,
  }))
);

export type {
  ChatComposerInputSuggestion,
  ChatComposerInputTrigger,
  ChatComposerInputFormat,
  ChatComposerInputToken,
  ChatComposerInputTokenRule,
};

/** Character offsets into the input's `value`. */
export interface ChatComposerInputSelection {
  start: number;
  end: number;
}

export interface ChatComposerInputHandle {
  focus: () => void;
  /** The selection in `value`. Null in Markdown format or before the editor loads. */
  getSelection: () => ChatComposerInputSelection | null;
  /** Selects a range of `value` and focuses the input. Plain format only. */
  setSelection: (start: number, end?: number) => void;
  /**
   * Replaces a range of `value` with `text`, puts the caret after it, and
   * reports the new value through `onChange`. Plain format only.
   */
  replaceRange: (start: number, end: number, text: string) => void;
}

export interface ChatComposerInputProps {
  ref?: Ref<ChatComposerInputHandle>;
  value: string;
  onChange: (value: string) => void;
  /**
   * `markdown` edits formatted text and reports Markdown. `plain` keeps the
   * value as typed, with no formatting. Changing it remounts the editor.
   */
  format?: ChatComposerInputFormat;
  /**
   * Plain format only: shows each match as an atomic chip whose text in
   * `value` is the match itself. Chips form when the host sets `value`, on
   * paste and through `replaceRange`; typed text stays text. Memoize the
   * array; a new one re-scans the draft.
   */
  tokenRules?: readonly ChatComposerInputTokenRule[];
  /**
   * Plain format only: characters that start a suggestion word, such as `@`
   * or `/`, at the start of a line or after whitespace.
   */
  triggers?: readonly string[];
  /** The trigger word at the caret, or null. Use it to load `suggestions`. */
  onTriggerChange?: (trigger: ChatComposerInputTrigger | null) => void;
  /** Shown in a menu above the trigger word while one is active. */
  suggestions?: readonly ChatComposerInputSuggestion[];
  /** Shown when `suggestions` is empty, such as while loading. Without it, an empty list closes the menu. */
  suggestionsEmptyText?: string;
  /** Accessible name of the suggestion list. Defaults to "Suggestions". */
  suggestionsLabel?: string;
  /**
   * Runs on Enter, Tab, or click. Return text to replace the trigger word
   * with, or nothing to leave the draft as is.
   */
  onSuggestionSelect?: (
    suggestion: ChatComposerInputSuggestion,
    trigger: ChatComposerInputTrigger
  ) => string | void;
  /**
   * Runs before the input handles a key, outside IME composition. Call
   * `event.preventDefault()` to stop the input, including sending on Enter.
   * Gets the DOM `KeyboardEvent`, not React's synthetic event.
   */
  onKeyDown?: (event: KeyboardEvent) => void;
  /** Runs on key release, outside IME composition, with the DOM `KeyboardEvent`. */
  onKeyUp?: (event: KeyboardEvent) => void;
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

export function ChatComposerInput({
  minHeight = 40,
  maxHeight = 240,
  ...props
}: ChatComposerInputProps) {
  return (
    // A failed editor load or render falls back to plain text so the message
    // can still be written and sent. React caches a rejected lazy import, so a
    // retry would not reload it; the fallback stays until the page reloads.
    <ErrorBoundary
      fallback={() => (
        <ChatComposerPlainInput
          {...props}
          minHeight={minHeight}
          maxHeight={maxHeight}
        />
      )}
    >
      <Suspense
        fallback={
          <div
            className={cn(
              'flex flex-col justify-center overflow-hidden px-space-1',
              props.className
            )}
            style={{ minHeight, maxHeight }}
            role="status"
            aria-label="Loading message editor"
          >
            <Skeleton className="w-2/3" />
          </div>
        }
      >
        <RichInput
          {...props}
          key={props.format ?? 'markdown'}
          minHeight={minHeight}
          maxHeight={maxHeight}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
