import { Fragment, useRef, useState } from 'react';

import { ArrowDownIcon } from '@phosphor-icons/react/dist/ssr/ArrowDown';
import { ArrowsDownUpIcon } from '@phosphor-icons/react/dist/ssr/ArrowsDownUp';
import { ArrowUpIcon } from '@phosphor-icons/react/dist/ssr/ArrowUp';
import { DotsSixVerticalIcon } from '@phosphor-icons/react/dist/ssr/DotsSixVertical';
import { DotsThreeIcon } from '@phosphor-icons/react/dist/ssr/DotsThree';
import { flexRender } from '@tanstack/react-table';

import { cn } from '../../utils/cn';
import zIndices from '../../utils/zIndices';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import { canReorder, columnLabel, moveColumn } from './columnUtils';
import type { MacawTableProps } from './types';

const REVEAL_ON_HEADER =
  'opacity-0 group-hover/header:opacity-100 group-focus-within/header:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none';

export function MacawTableHeader<TData>(
  props: MacawTableProps<TData> & {
    /** Receives polite announcements; rendered outside the column headers. */
    onAnnounce: (message: string) => void;
  }
) {
  'use no memo';
  const { table, columnOptions } = props;
  const draggedId = useRef<string | null>(null);
  const pendingFilter = useRef<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const hasSpacer = !table
    .getCenterVisibleLeafColumns()
    .some((column) => columnOptions?.[column.id]?.fill);
  const leftGroups = table.getLeftHeaderGroups();
  const centerGroups = table.getCenterHeaderGroups();
  const rightGroups = table.getRightHeaderGroups();
  const groups = table.getHeaderGroups().map((group, index) => ({
    ...group,
    headers: [
      ...(leftGroups[index]?.headers ?? []),
      ...(centerGroups[index]?.headers ?? []),
      ...(hasSpacer ? [null] : []),
      ...(rightGroups[index]?.headers ?? []),
    ],
  }));
  const reorderable = props.enableColumnReordering && groups.length === 1;
  const columns = [
    ...table.getLeftVisibleLeafColumns(),
    ...table.getCenterVisibleLeafColumns(),
    ...table.getRightVisibleLeafColumns(),
  ];
  const visibleMovable = columns.filter((column) =>
    canReorder(column, columnOptions?.[column.id])
  );

  const move = (from: string, to: string) => {
    if (from === to) return;
    const column = visibleMovable.find((column) => column.id === from);
    if (!column || !visibleMovable.some((column) => column.id === to)) return;
    const position = columns.findIndex((column) => column.id === to) + 1;
    moveColumn(table, from, to, columnOptions);
    props.onAnnounce(`Moved ${columnLabel(column)} to column ${position}`);
  };

  return (
    <>
      {groups.map((group) => (
        <tr key={group.id} className="group/header-row">
          {group.headers.map((header) => {
            if (!header)
              return (
                <th
                  key="spacer"
                  aria-hidden
                  role="presentation"
                  className="border-b border-subtle bg-surface-level-1 p-0"
                />
              );
            const column = header.column;
            const options = columnOptions?.[column.id];
            const leaves = header
              .getLeafHeaders()
              .filter((leaf) => leaf.subHeaders.length === 0);
            const pinned = leaves[0]?.column.getIsPinned();
            const sorted = column.getIsSorted();
            const label = columnLabel(column);
            const isLeaf =
              !header.isPlaceholder && header.subHeaders.length === 0;
            const canMove =
              reorderable && isLeaf && canReorder(column, options);
            const moveIndex = visibleMovable.findIndex(
              (c) => c.id === column.id
            );
            const sortIcon =
              sorted === 'asc'
                ? ArrowUpIcon
                : sorted === 'desc'
                  ? ArrowDownIcon
                  : ArrowsDownUpIcon;
            const canSort = !header.isPlaceholder && column.getCanSort();
            const sortInMenu = !!props.enableColumnActions && canSort;
            const canFilter =
              props.enableColumnActions &&
              !!props.onFilterColumn &&
              !header.isPlaceholder &&
              column.getCanFilter();
            const menuGroups = [
              (sortInMenu || canFilter) && (
                <Fragment key="sort">
                  {sortInMenu && (
                    <>
                      <DropdownMenuItem
                        disabled={props.disabled}
                        onSelect={() => column.toggleSorting(false)}
                      >
                        Sort ascending
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={props.disabled}
                        onSelect={() => column.toggleSorting(true)}
                      >
                        Sort descending
                      </DropdownMenuItem>
                      {sorted &&
                        table.options.enableSortingRemoval !== false && (
                          <DropdownMenuItem
                            disabled={props.disabled}
                            onSelect={() => column.clearSorting()}
                          >
                            Clear sort
                          </DropdownMenuItem>
                        )}
                    </>
                  )}
                  {canFilter && (
                    <DropdownMenuItem
                      disabled={props.disabled}
                      onSelect={() => {
                        pendingFilter.current = column.id;
                      }}
                    >
                      Filter {label}
                    </DropdownMenuItem>
                  )}
                </Fragment>
              ),
              canMove && (
                <Fragment key="move">
                  <DropdownMenuItem
                    disabled={props.disabled || moveIndex === 0}
                    onSelect={() =>
                      move(column.id, visibleMovable[moveIndex - 1].id)
                    }
                  >
                    Move left
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={
                      props.disabled || moveIndex === visibleMovable.length - 1
                    }
                    onSelect={() =>
                      move(column.id, visibleMovable[moveIndex + 1].id)
                    }
                  >
                    Move right
                  </DropdownMenuItem>
                </Fragment>
              ),
              props.enableColumnActions && isLeaf && column.getCanHide() && (
                <DropdownMenuItem
                  key="hide"
                  disabled={props.disabled}
                  onSelect={() => column.toggleVisibility(false)}
                >
                  Hide column
                </DropdownMenuItem>
              ),
            ].filter(Boolean);
            return (
              <th
                key={header.id}
                scope={header.colSpan > 1 ? 'colgroup' : 'col'}
                colSpan={header.colSpan}
                aria-colindex={columns.indexOf(leaves[0].column) + 1}
                aria-sort={
                  sorted === 'asc'
                    ? 'ascending'
                    : sorted === 'desc'
                      ? 'descending'
                      : undefined
                }
                data-column-id={column.id}
                className={cn(
                  'group/header relative border-b border-subtle bg-surface-level-1 px-space-2 py-space-2 text-left align-middle',
                  props.showColumnDividers && 'border-r',
                  dropId === column.id && 'ring-2 ring-focus',
                  options?.headerClassName
                )}
                style={{
                  width:
                    options?.fill && !pinned ? undefined : header.getSize(),
                  ...(pinned
                    ? {
                        position: 'sticky',
                        left:
                          pinned === 'left'
                            ? leaves[0].column.getStart('left')
                            : undefined,
                        right:
                          pinned === 'right'
                            ? leaves[leaves.length - 1].column.getAfter('right')
                            : undefined,
                        zIndex: zIndices.tableStickyHeader,
                      }
                    : {}),
                }}
                onDragOver={(event) => {
                  if (canMove && draggedId.current) {
                    event.preventDefault();
                    setDropId(column.id);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (canMove && draggedId.current)
                    move(draggedId.current, column.id);
                  draggedId.current = null;
                  setDropId(null);
                }}
              >
                <div className="flex min-w-0 items-center gap-space-1">
                  <Text
                    as="span"
                    variant="sm"
                    weight="medium"
                    color="secondary"
                    className="min-w-0 flex-1 truncate"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          column.columnDef.header,
                          header.getContext()
                        )}
                  </Text>
                  {canMove && (
                    <IconButton
                      disabled={props.disabled}
                      draggable={!props.disabled}
                      onDragStart={(event) => {
                        draggedId.current = column.id;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', column.id);
                      }}
                      onDragEnd={() => {
                        draggedId.current = null;
                        setDropId(null);
                      }}
                      icon={DotsSixVerticalIcon}
                      iconWeight="regular"
                      label={`Move ${label}`}
                      size="xs"
                      variant="plain"
                      color="secondary"
                      tooltipProps={{
                        title:
                          'Drag to reorder, or use Left and Right arrow keys',
                      }}
                      className={cn('cursor-grab', REVEAL_ON_HEADER)}
                      onKeyDown={(event) => {
                        if (
                          event.key !== 'ArrowLeft' &&
                          event.key !== 'ArrowRight'
                        )
                          return;
                        event.preventDefault();
                        const target =
                          visibleMovable[
                            moveIndex + (event.key === 'ArrowLeft' ? -1 : 1)
                          ];
                        if (target) move(column.id, target.id);
                      }}
                    />
                  )}
                  {canSort && !sortInMenu && (
                    <IconButton
                      disabled={props.disabled}
                      icon={sortIcon}
                      iconWeight="regular"
                      label={
                        column.getNextSortingOrder()
                          ? `Sort ${label} ${column.getNextSortingOrder() === 'asc' ? 'ascending' : 'descending'}`
                          : `Remove sort for ${label}`
                      }
                      size="xs"
                      variant="plain"
                      color="secondary"
                      className={sorted ? undefined : REVEAL_ON_HEADER}
                      onClick={column.getToggleSortingHandler()}
                    />
                  )}
                  {!header.isPlaceholder &&
                    options?.renderHeaderActions?.(column, table)}
                  {!header.isPlaceholder && menuGroups.length > 0 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <IconButton
                          disabled={props.disabled}
                          icon={sortInMenu && sorted ? sortIcon : DotsThreeIcon}
                          iconWeight="regular"
                          label={`Actions for ${label}`}
                          size="xs"
                          variant="plain"
                          color="secondary"
                          className={cn(
                            !sorted && REVEAL_ON_HEADER,
                            'data-[state=open]:opacity-100'
                          )}
                        />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        onCloseAutoFocus={(event) => {
                          if (pendingFilter.current !== column.id) return;

                          pendingFilter.current = null;
                          event.preventDefault();
                          props.onFilterColumn?.(column.id);
                        }}
                      >
                        {menuGroups.map((group, index) => (
                          <Fragment key={index}>
                            {index > 0 && <DropdownMenuSeparator />}
                            {group}
                          </Fragment>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  {!header.isPlaceholder &&
                    column.getCanResize() &&
                    header.subHeaders.length === 0 && (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${label}`}
                        aria-valuemin={column.columnDef.minSize ?? 20}
                        aria-valuemax={
                          column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER
                        }
                        aria-valuenow={column.getSize()}
                        tabIndex={0}
                        className={cn(
                          'absolute inset-y-0 flex w-2 cursor-col-resize touch-none items-center justify-center outline-hidden focus-visible:ring-2 focus-visible:ring-focus',
                          table.options.columnResizeDirection === 'rtl'
                            ? 'left-0'
                            : 'right-0',
                          column.getIsResizing() && 'bg-brand-muted'
                        )}
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        onDoubleClick={() => column.resetSize()}
                        onKeyDown={(event) => {
                          if (event.key === 'Home') {
                            event.preventDefault();
                            column.resetSize();
                            return;
                          }
                          if (
                            event.key !== 'ArrowLeft' &&
                            event.key !== 'ArrowRight'
                          )
                            return;
                          event.preventDefault();
                          const size = Math.min(
                            column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER,
                            Math.max(
                              column.columnDef.minSize ?? 20,
                              column.getSize() +
                                (event.key === 'ArrowRight' ? 10 : -10) *
                                  (table.options.columnResizeDirection === 'rtl'
                                    ? -1
                                    : 1)
                            )
                          );
                          table.setColumnSizing((old) => ({
                            ...old,
                            [column.id]: size,
                          }));
                        }}
                      >
                        <span
                          className={cn(
                            'h-full w-px border-l border-transparent',
                            props.showColumnDividers && 'border-subtle',
                            column.getIsResizing()
                              ? 'border-brand'
                              : 'group-hover/header-row:border-subtle'
                          )}
                        />
                      </div>
                    )}
                </div>
              </th>
            );
          })}
        </tr>
      ))}
    </>
  );
}
