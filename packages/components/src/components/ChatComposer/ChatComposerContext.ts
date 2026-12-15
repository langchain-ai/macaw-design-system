import { createContext, useContext, type RefObject } from 'react';

export interface ChatComposerContextValue {
  disabled: boolean;
  canSubmit: boolean;
  action: 'send' | 'sending' | 'stop' | 'stopping';
  submit?: () => void;
  onStop?: () => void;
  onFilesSelected?: (files: File[]) => void;
  /** Set by ChatComposerInput; returns false when the input cannot take focus. */
  inputFocusRef?: RefObject<(() => boolean) | null>;
}

export const ChatComposerContext =
  createContext<ChatComposerContextValue | null>(null);

// Node views render through portals and need input-level editability updates.
export const ChatComposerInputEditableContext = createContext(false);

export interface ChatComposerInputKeyHooks {
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
}

// Code blocks are separate editors whose key events ProseMirror ignores.
export const ChatComposerInputKeyHooksContext =
  createContext<ChatComposerInputKeyHooks>({});

export function useChatComposerContext() {
  const context = useContext(ChatComposerContext);
  if (!context) {
    throw new Error('ChatComposer parts must be inside a ChatComposer.');
  }
  return context;
}

export function isComposingKey(event: KeyboardEvent) {
  // Safari can end composition before dispatching the confirming Enter.
  return event.isComposing || event.keyCode === 229;
}

export function isComposerSubmitKey(event: KeyboardEvent, multiline = false) {
  return (
    event.key === 'Enter' &&
    !event.shiftKey &&
    !event.altKey &&
    !isComposingKey(event) &&
    (!multiline || event.metaKey || event.ctrlKey)
  );
}
