import { useEffect, useLayoutEffect, useRef } from 'react';

import type { IconComponent } from '../../utils/icon-types';
import { Command, CommandEmpty, CommandItem, CommandList } from '../Command';
import { Icon } from '../Icon';
import { Popover, PopoverAnchor, PopoverContent } from '../Popover';
import { Text } from '../Text';
import { isComposingKey } from './ChatComposerContext';

export interface ChatComposerInputSuggestion {
  /** Unique within the list. */
  value: string;
  /** Defaults to `value`. */
  label?: string;
  description?: string;
  icon?: IconComponent;
  disabled?: boolean;
}

interface ChatComposerSuggestionsProps {
  open: boolean;
  anchorRect: () => DOMRect;
  label: string;
  suggestions: readonly ChatComposerInputSuggestion[];
  activeValue: string | null;
  emptyText?: string;
  editorElement: HTMLElement | null;
  onActiveChange: (value: string) => void;
  onIdsChange: (ids: { list?: string; active?: string }) => void;
  onSelect: (suggestion: ChatComposerInputSuggestion) => void;
  onDismiss: () => void;
}

export function ChatComposerSuggestions({
  open,
  anchorRect,
  label,
  suggestions,
  activeValue,
  emptyText,
  editorElement,
  onActiveChange,
  onIdsChange,
  onSelect,
  onDismiss,
}: ChatComposerSuggestionsProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const virtualAnchor = useRef({ getBoundingClientRect: anchorRect });
  virtualAnchor.current.getBoundingClientRect = anchorRect;

  // cmdk assigns the list and item ids, so read them from the DOM.
  const reportIds = () => {
    const list = listRef.current;
    const active = Array.from(
      list?.querySelectorAll<HTMLElement>('[cmdk-item]') ?? []
    ).find((item) => item.dataset.value === activeValue);
    active?.scrollIntoView({ block: 'nearest' });
    onIdsChange(
      open && list
        ? { list: list.id, ...(active?.id ? { active: active.id } : {}) }
        : {}
    );
  };
  useLayoutEffect(reportIds);

  // Radix handles Escape on the document in the capture phase and cancels it,
  // which would take the key from an IME that is composing.
  useEffect(() => {
    if (!open) return;
    const view = editorElement?.ownerDocument.defaultView;
    const keepImeEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isComposingKey(event)) {
        event.stopPropagation();
      }
    };
    view?.addEventListener('keydown', keepImeEscape, true);
    return () => view?.removeEventListener('keydown', keepImeEscape, true);
  }, [open, editorElement]);

  return (
    <Popover open={open}>
      <PopoverAnchor virtualRef={virtualAnchor} />
      <PopoverContent
        side="top"
        align="start"
        className="w-[min(24rem,calc(100vw-2rem))] p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onEscapeKeyDown={onDismiss}
        onInteractOutside={(event) => {
          const target = event.target as Node | null;
          if (target && editorElement?.contains(target)) {
            event.preventDefault();
            return;
          }
          onDismiss();
        }}
      >
        <Command
          shouldFilter={false}
          loop
          value={activeValue ?? ''}
          onValueChange={onActiveChange}
          className="p-space-1"
        >
          <CommandList
            ref={(node) => {
              listRef.current = node;
              if (node) reportIds();
            }}
            label={label}
          >
            {emptyText !== undefined && (
              <CommandEmpty>
                <Text as="span" variant="xs" color="tertiary">
                  {emptyText}
                </Text>
              </CommandEmpty>
            )}
            {suggestions.map((suggestion) => (
              <CommandItem
                key={suggestion.value}
                value={suggestion.value}
                disabled={suggestion.disabled}
                // Keeps focus, and the caret, in the message.
                onMouseDown={(event) => event.preventDefault()}
                onSelect={() => onSelect(suggestion)}
                className="gap-space-2"
              >
                {suggestion.icon && (
                  <Icon
                    icon={suggestion.icon}
                    size="md"
                    className="shrink-0 text-tertiary"
                  />
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">
                    {suggestion.label ?? suggestion.value}
                  </span>
                  {suggestion.description && (
                    <Text
                      as="span"
                      variant="xs"
                      className="truncate text-tertiary"
                    >
                      {suggestion.description}
                    </Text>
                  )}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
