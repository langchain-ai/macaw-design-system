import type { ComponentPropsWithRef, MouseEvent } from 'react';
import { useContext, useEffect, useId, useRef, useState } from 'react';

import { ArrowUpIcon } from '@phosphor-icons/react/dist/ssr/ArrowUp';
import { DotsSixVerticalIcon } from '@phosphor-icons/react/dist/ssr/DotsSixVertical';
import { QueueIcon } from '@phosphor-icons/react/dist/ssr/Queue';
import { XIcon } from '@phosphor-icons/react/dist/ssr/X';
import { useControllableState } from '@radix-ui/react-use-controllable-state';

import { cn } from '../../utils/cn';
import { Button } from '../Button';
import { ChatToolCallCaret } from '../ChatToolCall/ChatToolCallCaret';
import { ChatToolCallCollapse } from '../ChatToolCall/ChatToolCallCollapse';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import { ChatComposerContext } from './ChatComposerContext';

export interface ChatComposerQueueItem {
  id: string;
  text: string;
}

export type ChatComposerQueueProps = Omit<
  ComponentPropsWithRef<'section'>,
  'children'
> & {
  /** Messages waiting to send, first to send first. */
  items: readonly ChatComposerQueueItem[];
  /** Sends a message without waiting for the queue. Hidden when omitted. */
  onSendNow?: (id: string) => void;
  /** Removes a message before it sends. Hidden when omitted. */
  onCancel?: (id: string) => void;
  /**
   * Moves a message to `toIndex` in the queue. Without it the messages can't
   * be reordered.
   */
  onMove?: (id: string, toIndex: number) => void;
  expanded?: boolean;
  /** Defaults to `true`. */
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

type RowAction = 'sendNow' | 'cancel';

/**
 * Messages queued behind the running agent, for `ChatComposer`'s `drawer`.
 * Each one can be sent now, canceled, or dragged into a new order; the grip
 * also moves a message with the Up and Down arrow keys. Collapsed, it shows
 * the count and the next message. Renders nothing when the queue is empty.
 */
export function ChatComposerQueue({
  items,
  onSendNow,
  onCancel,
  onMove,
  expanded,
  defaultExpanded = true,
  onExpandedChange,
  className,
  ...props
}: ChatComposerQueueProps) {
  const idPrefix = useId();
  const listId = `${idPrefix}-list`;
  const nextId = `${idPrefix}-next`;
  const [isExpanded = true, setExpanded] = useControllableState({
    prop: expanded,
    defaultProp: defaultExpanded,
    onChange: onExpandedChange,
  });
  const actionsDisabled = useContext(ChatComposerContext)?.disabled ?? false;
  const listRef = useRef<HTMLUListElement>(null);
  const draggedId = useRef<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const removing = useRef<{
    index: number;
    action: RowAction;
    button: HTMLButtonElement;
  } | null>(null);

  // A sent or canceled row takes focus with it; hand focus to the same button
  // on the row that takes its place.
  useEffect(() => {
    const pending = removing.current;
    removing.current = null;
    const list = listRef.current;
    const focusLost =
      !document.activeElement || document.activeElement === document.body;
    if (!pending || !list || pending.button.isConnected || !focusLost) return;
    const rows = list.querySelectorAll('li');
    const row = rows[Math.min(pending.index, rows.length - 1)];
    row
      ?.querySelector<HTMLButtonElement>(`[data-action="${pending.action}"]`)
      ?.focus();
  }, [items]);

  if (items.length === 0) return null;

  const reorderable = onMove !== undefined && items.length > 1;

  const move = (id: string, slot: number) => {
    const from = items.findIndex((item) => item.id === id);
    // Every row below the dragged one shifts up once it leaves.
    const to = slot > from ? slot - 1 : slot;
    if (!onMove || from === -1 || to === from) return;
    onMove(id, to);
    setAnnouncement(`Moved to position ${to + 1} of ${items.length}`);
  };

  const endDrag = () => {
    draggedId.current = null;
    setDropIndex(null);
  };

  const remove = (
    event: MouseEvent<HTMLButtonElement>,
    index: number,
    action: RowAction,
    run: () => void
  ) => {
    removing.current = { index, action, button: event.currentTarget };
    run();
  };

  return (
    <section
      aria-label="Queued messages"
      className={cn(
        'flex min-w-0 flex-col bg-surface-level-2 px-space-4 py-space-2 font-sans text-primary',
        className
      )}
      {...props}
    >
      <Button
        type="button"
        variant="plain"
        color="secondary"
        size="sm"
        aria-label={`Queued messages: ${items.length}`}
        aria-describedby={isExpanded ? undefined : nextId}
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={() => setExpanded(!isExpanded)}
        className="h-auto min-w-0 justify-start gap-space-2 border-0 bg-transparent px-0 py-space-1 text-left shadow-none hover:bg-transparent dark:hover:bg-transparent"
      >
        <QueueIcon
          size={14}
          aria-hidden="true"
          className="shrink-0 text-icon-secondary"
        />
        <Text as="span" variant="xs" weight="medium">
          Queued
        </Text>
        <Text
          as="span"
          variant="xs"
          color="secondary"
          className="shrink-0 tabular-nums"
        >
          {items.length}
        </Text>
        {!isExpanded && (
          <Text
            id={nextId}
            as="span"
            variant="xs"
            color="tertiary"
            className="min-w-0 truncate"
          >
            {items[0].text}
          </Text>
        )}
        <ChatToolCallCaret open={isExpanded} className="ml-auto" />
      </Button>
      <ChatToolCallCollapse
        open={isExpanded}
        id={listId}
        className="pt-space-1"
      >
        <ul
          ref={listRef}
          // Three and a half rows, so a cut-off row shows there is more to scroll.
          className="-mx-space-2 flex max-h-[5.25rem] flex-col overflow-y-auto overscroll-contain"
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setDropIndex(null);
            }
          }}
        >
          {items.map((item, index) => {
            const textId = `${idPrefix}-${item.id}`;
            return (
              <li
                key={item.id}
                className={cn(
                  'group/row relative flex min-h-6 min-w-0 shrink-0 items-center gap-space-1 rounded-md pr-space-1 pl-space-1 hover:bg-surface-level-3',
                  dropIndex === index &&
                    'before:absolute before:inset-x-space-1 before:-top-px before:h-0.5 before:rounded-full before:bg-brand',
                  dropIndex === items.length &&
                    index === items.length - 1 &&
                    'after:absolute after:inset-x-space-1 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand'
                )}
                // Only keyboard focus unclamps the message; a mouse press must not
                // grow the row and move the button out from under the pointer.
                onFocus={(event) => {
                  if (event.target.matches(':focus-visible')) {
                    event.currentTarget.scrollIntoView({ block: 'nearest' });
                  }
                }}
                onDragOver={(event) => {
                  if (!draggedId.current) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  const { top, height } =
                    event.currentTarget.getBoundingClientRect();
                  setDropIndex(
                    event.clientY < top + height / 2 ? index : index + 1
                  );
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (draggedId.current && dropIndex !== null) {
                    move(draggedId.current, dropIndex);
                  }
                  endDrag();
                }}
              >
                {reorderable ? (
                  <IconButton
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      draggedId.current = item.id;
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', item.text);
                      const row = event.currentTarget.closest('li');
                      if (row) event.dataTransfer.setDragImage(row, 12, 12);
                    }}
                    onDragEnd={endDrag}
                    onKeyDown={(event) => {
                      if (
                        event.key !== 'ArrowUp' &&
                        event.key !== 'ArrowDown'
                      ) {
                        return;
                      }
                      event.preventDefault();
                      const slot =
                        event.key === 'ArrowUp' ? index - 1 : index + 2;
                      if (slot >= 0 && slot <= items.length)
                        move(item.id, slot);
                    }}
                    icon={DotsSixVerticalIcon}
                    iconWeight="regular"
                    label="Reorder"
                    disabled={actionsDisabled}
                    aria-describedby={textId}
                    tooltipProps={{
                      title:
                        'Drag to reorder, or use the Up and Down arrow keys',
                    }}
                    color="secondary"
                    variant="plain"
                    size="xs"
                    className="cursor-grab transition-opacity duration-fast motion-reduce:transition-none pointer-fine:opacity-0 pointer-fine:focus-visible:opacity-100 pointer-fine:group-hover/row:opacity-100"
                  />
                ) : (
                  // Keeps every message on the same left edge as the header.
                  <span aria-hidden="true" className="w-5 shrink-0" />
                )}
                <Text
                  id={textId}
                  as="span"
                  variant="sm"
                  className="min-w-0 flex-1 truncate group-has-[:focus-visible]/row:whitespace-normal group-has-[:focus-visible]/row:break-words"
                  title={item.text}
                >
                  {item.text}
                </Text>
                {onSendNow && (
                  <IconButton
                    type="button"
                    data-action="sendNow"
                    icon={ArrowUpIcon}
                    iconWeight="regular"
                    label="Send now"
                    disabled={actionsDisabled}
                    aria-describedby={textId}
                    color="secondary"
                    variant="plain"
                    size="xs"
                    onClick={(event) =>
                      remove(event, index, 'sendNow', () => onSendNow(item.id))
                    }
                  />
                )}
                {onCancel && (
                  <IconButton
                    type="button"
                    data-action="cancel"
                    icon={XIcon}
                    iconWeight="regular"
                    label="Cancel"
                    disabled={actionsDisabled}
                    aria-describedby={textId}
                    color="secondary"
                    variant="plain"
                    size="xs"
                    onClick={(event) =>
                      remove(event, index, 'cancel', () => onCancel(item.id))
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      </ChatToolCallCollapse>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  );
}
