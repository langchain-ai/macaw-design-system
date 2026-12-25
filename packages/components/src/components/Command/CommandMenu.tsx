import type { ReactNode } from 'react';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';

import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';

import { CheckIcon } from '../../icons/PaddedPhosphorIcons';
import { cn } from '../../utils/cn';
import {
  OPTION_ROW_SIZES,
  type OptionRowSize,
} from '../../utils/componentSizes';
import { Icon } from '../Icon';
import type { InputSize, InputVariant } from '../Input/inputStyles';
import { Text } from '../Text';
import { Tooltip } from '../Tooltip';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from './Command';

export interface CommandMenuItem {
  /** Unique value used for selection and filtering */
  value: string;
  /** Display label (defaults to value if not provided) */
  label?: string;
  /** Secondary description text displayed below the label */
  description?: string;
  /** Element displayed on the right side of the item (e.g. badge, shortcut) */
  rightDecorator?: ReactNode;
  /** Whether this item is disabled */
  disabled?: boolean;
  /** Extra search terms for filtering */
  keywords?: string[];
}

export interface CommandMenuGroup {
  /** Optional heading displayed above the group */
  heading?: string;
  /** Items in this group */
  items: CommandMenuItem[];
}

interface CommandMenuBaseProps {
  /** Callback when an item is selected */
  onSelect: (value: string) => void;
  /** The currently selected value. When set, a check icon is shown next to the selected item, and a menu without search opens with it highlighted. */
  value?: string;
  /** Placeholder text for the search input */
  placeholder?: string;
  /** Text shown when no items match the search */
  emptyText?: string;
  /** Hide the search input (default: false, search is visible) */
  hideSearch?: boolean;
  /** Show the leading selected-indicator slot in the default item layout (default: true). Set false for action menus that track no selection so labels sit flush-left. */
  showSelectedIndicator?: boolean;
  /** Disable client-side filtering by cmdk (default: false). Set true for server-side filtering. */
  disableFilter?: boolean;
  /** Score an item for a nonempty query. Higher scores rank first; zero hides it. */
  filter?: (item: CommandMenuItem, query: string) => number;
  /** Callback when the search input value changes. Useful for server-side filtering. */
  onSearchChange?: (query: string) => void;
  /** Custom render function for each item */
  renderItem?: (item: CommandMenuItem, isSelected: boolean) => ReactNode;
  /** Size variant for the search input */
  inputSize?: InputSize;
  /**
   * Controls minimum row height and default label typography.
   * Descriptions and custom content may grow beyond the minimum height.
   */
  itemRowSize?: OptionRowSize;
  /** Visual variant for the search input */
  inputVariant?: InputVariant;
  /** Additional class name for the Command root */
  className?: string;
  /** Whether more items are currently being loaded */
  loading?: boolean;
  /** Number of skeleton rows to show while loading (default: 5) */
  loadingRows?: number;
  /** Callback when the user scrolls near the end of the list. Use for infinite loading. */
  onEndReached?: () => void;
  /** Distance in pixels from the bottom to trigger onEndReached (default: 50) */
  endReachedThresholdPx?: number;
}

export type CommandMenuProps = CommandMenuBaseProps &
  (
    | { /** Flat list of items */ items: CommandMenuItem[]; groups?: never }
    | {
        /** Grouped items with optional headings */ groups: CommandMenuGroup[];
        items?: never;
      }
  );

function TruncatedText({
  text,
  size,
  className,
}: {
  text: string;
  size: OptionRowSize | 'xs';
  className: string;
}) {
  const textRef = useRef<HTMLElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const container = textRef.current?.parentElement;
    if (!container) return;

    const measure = () => {
      const el = textRef.current;
      if (el) setIsTruncated(el.scrollWidth > el.clientWidth);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [text, size]);

  return (
    <Tooltip title={isTruncated ? text : undefined}>
      <Text
        ref={textRef}
        as="span"
        variant={size}
        className={cn('truncate', className)}
      >
        {text}
      </Text>
    </Tooltip>
  );
}

export function CommandMenu({
  items,
  groups,
  onSelect,
  value,
  placeholder = 'Search...',
  emptyText = 'No results found.',
  hideSearch,
  showSelectedIndicator = true,
  disableFilter,
  filter,
  onSearchChange,
  renderItem,
  inputSize = 'sm',
  itemRowSize = 'md',
  inputVariant = 'plain',
  className,
  loading = false,
  loadingRows = 5,
  onEndReached,
  endReachedThresholdPx = 50,
}: CommandMenuProps) {
  const [query, setQuery] = useState('');
  const useCustomFilter = Boolean(filter && !disableFilter);
  const rankItems = (items: CommandMenuItem[]) =>
    items
      .map((item) => ({ item, score: filter?.(item, query) ?? 0 }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score);
  const visibleItems =
    useCustomFilter && query && items
      ? rankItems(items).map(({ item }) => item)
      : items;
  const visibleGroups =
    useCustomFilter && query && groups
      ? groups
          .map((group) => ({ ...group, ranked: rankItems(group.items) }))
          .flatMap(({ heading, ranked }) =>
            ranked[0]
              ? [
                  {
                    heading,
                    score: ranked[0].score,
                    items: ranked.map(({ item }) => item),
                  },
                ]
              : []
          )
          .sort((a, b) => b.score - a.score)
      : groups;

  // A disabled or missing selection must not prevent cmdk from choosing the first enabled row.
  const menuItems = items ?? groups?.flatMap((group) => group.items) ?? [];
  const canHighlightSelection =
    hideSearch &&
    menuItems.some((item) => item.value === value && !item.disabled);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!onEndReached) return;
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
      if (scrollHeight - scrollTop - clientHeight <= endReachedThresholdPx) {
        onEndReached();
      }
    },
    [onEndReached, endReachedThresholdPx]
  );

  const renderItems = (menuItems: CommandMenuItem[]) =>
    menuItems.map((item) => {
      const isSelected = item.value === value;
      const label = item.label ?? item.value;
      return (
        <CommandItem
          key={item.value}
          value={item.value}
          keywords={
            item.label ? [item.label, ...(item.keywords ?? [])] : item.keywords
          }
          disabled={item.disabled}
          onSelect={() => onSelect(item.value)}
          size={itemRowSize}
          className="gap-space-2"
        >
          {renderItem ? (
            renderItem(item, isSelected)
          ) : (
            <>
              {showSelectedIndicator && (
                <Icon
                  icon={CheckIcon}
                  size="md"
                  className={cn(
                    'shrink-0',
                    isSelected ? 'opacity-100' : 'opacity-0'
                  )}
                />
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                <TruncatedText
                  text={label}
                  size={itemRowSize}
                  className={cn(
                    'tracking-normal',
                    itemRowSize === 'sm' ? 'leading-4' : 'leading-5'
                  )}
                />
                {item.description && (
                  <TruncatedText
                    text={item.description}
                    size="xs"
                    className="text-tertiary"
                  />
                )}
              </div>
              {item.rightDecorator && (
                <div className="ml-auto shrink-0">{item.rightDecorator}</div>
              )}
            </>
          )}
        </CommandItem>
      );
    });

  return (
    <Command
      className={cn(
        'flex min-h-0 flex-col gap-1.5 p-space-1 outline-hidden',
        className
      )}
      shouldFilter={disableFilter || useCustomFilter ? false : undefined}
      defaultValue={canHighlightSelection ? value : undefined}
      label={placeholder}
      tabIndex={hideSearch ? 0 : -1}
    >
      {!hideSearch && (
        <CommandInput
          placeholder={placeholder}
          size={inputSize}
          variant={inputVariant}
          leftDecorator={
            <MagnifyingGlassIcon aria-hidden size={16} weight="regular" />
          }
          onValueChange={(search) => {
            if (useCustomFilter) setQuery(search.trim());
            onSearchChange?.(search);
          }}
        />
      )}
      {!loading && (
        <CommandEmpty role="status">
          <Text variant="sm">{emptyText}</Text>
        </CommandEmpty>
      )}
      <CommandList
        className="outline-hidden"
        onScroll={handleScroll}
        aria-busy={loading || undefined}
      >
        {visibleItems && renderItems(visibleItems)}
        {visibleGroups?.map((group, i) => (
          <Fragment key={group.heading ?? i}>
            {i > 0 && <CommandSeparator />}
            <CommandGroup heading={group.heading}>
              {renderItems(group.items)}
            </CommandGroup>
          </Fragment>
        ))}
        {loading && (
          <div
            aria-hidden
            className="flex flex-col gap-space-1 px-space-2 py-space-1"
          >
            {Array.from({ length: loadingRows }, (_, i) => (
              <div
                key={i}
                className={cn(
                  'animate-pulse rounded-md bg-tertiary',
                  OPTION_ROW_SIZES[itemRowSize].minHeightClassName
                )}
              />
            ))}
          </div>
        )}
      </CommandList>
    </Command>
  );
}
