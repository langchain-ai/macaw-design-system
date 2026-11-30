import type { ReactNode, Ref } from 'react';

import type { RichTextEditorKeyDownHandler } from './RichTextEditorContext';

export type RichTextEditorVariant = 'outlined' | 'plain';

export interface RichTextEditorHandle {
  /**
   * Focuses the editor. `preserve` keeps the last caret position, or starts at
   * the end before the editor was first focused. Returns false when the editor
   * cannot take focus.
   */
  focus: (position?: 'start' | 'end' | 'preserve') => boolean;
}

export interface RichTextEditorProps {
  ref?: Ref<RichTextEditorHandle>;
  /** Markdown. */
  value: string;
  /** Receives Markdown on every edit. */
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoFocus?: boolean;
  /** `outlined` draws the field border; `plain` embeds in another surface. */
  variant?: RichTextEditorVariant;
  /** Visible label. Without it, pass `aria-label`. */
  label?: ReactNode;
  hintText?: string;
  isError?: boolean;
  required?: boolean;
  id?: string;
  /** Height in px before the text grows. */
  minHeight?: number;
  /** Height in px the editor grows to before it scrolls. */
  maxHeight?: number;
  /** Shows the selection menu for links, marks, and block types. */
  formattingMenu?: boolean;
  /**
   * Runs before the editor's own key handling, including inside code blocks.
   * Return true to consume the key. `multiline` is true where Enter continues
   * a block, so hosts can save or send only from plain text.
   */
  onKeyDown?: RichTextEditorKeyDownHandler;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}
