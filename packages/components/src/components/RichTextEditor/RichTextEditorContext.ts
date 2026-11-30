import { createContext } from 'react';

export interface RichTextEditorKeyDownContext {
  /**
   * True in a list, quote, or code block, or on a typed code fence, where
   * Enter continues the block instead of finishing the entry.
   */
  multiline: boolean;
}

/** Return true when the key is handled; the editor then skips its default. */
export type RichTextEditorKeyDownHandler = (
  event: KeyboardEvent,
  context: RichTextEditorKeyDownContext
) => boolean;

// Node views render through portals and need input-level updates.
export const RichTextEditorContext = createContext<{
  editable: boolean;
  onKeyDown?: RichTextEditorKeyDownHandler;
}>({ editable: false });
