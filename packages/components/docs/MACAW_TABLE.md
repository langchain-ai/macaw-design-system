# MacawTable

A semantic table for an existing TanStack Table v8 instance, with optional
virtualization. Import from `@langchain/macaw-components/MacawTable`; the table
engine stays out of the root barrel. Load `@langchain/macaw-components/styles.css`
once at the application entry point. Requires `TooltipProvider` for icon controls.

```tsx
import { useMemo } from 'react';
import {
  MacawTable,
  MacawTableToolbar,
  MacawTablePagination,
  createMacawTableSelectionColumn,
  useMacawTable,
  type ColumnDef,
} from '@langchain/macaw-components/MacawTable';

type Item = { id: string; name: string };

function ItemsTable({ items }: { items: Item[] }) {
  const columns = useMemo<ColumnDef<Item>[]>(
    () => [
      createMacawTableSelectionColumn<Item>({
        getRowLabel: (item) => item.name,
      }),
      { accessorKey: 'name', header: 'Name', size: 280, minSize: 160 },
    ],
    []
  );
  const table = useMacawTable({
    data: items,
    columns,
    getRowId: (item) => item.id,
  });
  return (
    <>
      <MacawTableToolbar table={table} />
      <MacawTable table={table} label="Items" enableColumnActions />
      <MacawTablePagination table={table} />
    </>
  );
}
```

Use stable row IDs and memoized column definitions. Do not memoize JSX containing
the mutable table instance: its identity stays stable as state changes, including
under React Compiler. `useMacawTable` configures client sorting, filtering,
pagination, expansion, and live resizing; passing your own v8 instance is equivalent.

## Compose the table

| Need              | API / behavior                                                                                                                                                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search            | Toolbar `searchQuery` + `onSearchChange`; bind to `globalFilter` or server search. The caller owns debounce and analytics.                                                                                                                |
| Bulk actions      | Toolbar `bulkActions`, plus `selectedRows` for records resolved across server pages. The default count includes selected IDs on unloaded pages; the callback only receives loaded records.                                                |
| Selection         | `createMacawTableSelectionColumn({ getRowLabel })`, or your own column. Shift-click selects a visible range, respecting row selection restrictions.                                                                                       |
| Pagination        | `MacawTablePagination` adapts shared `Pagination` to TanStack with a page-size `Select`. `pageSizeOptions` customizes sizes; `nextPageAction` replaces an unavailable Next button.                                                        |
| Column visibility | Toolbar column picker, or standalone `MacawTableColumnVisibility`.                                                                                                                                                                        |
| Column actions    | `enableColumnActions` groups sorting, optional `onFilterColumn(id)`, movement, and hiding in one menu. Without it, sortable headers have a sort button.                                                                                   |
| Reordering        | `enableColumnReordering`: drag, Left/Right on the move handle, or move menu items. Hidden/fixed slots retain their order. Selection/action IDs, pinned columns, and `enableReordering: false` stay fixed. Grouped headers cannot reorder. |
| Resizing          | Drag a separator, use Left/Right in 10px steps, or Home/double-click to reset. TanStack min/max bounds apply.                                                                                                                             |
| Column layout     | `columnOptions[id]`: `fill`, `customTextOverflow`, `className`, `headerClassName`, `enableReordering`, `renderHeaderActions(column, table)`. Use `fill` on a non-resizable, unpinned column.                                              |
| Pinning           | TanStack `columnPinning`, e.g. `{ left: ['select'], right: ['actions'] }`. Sticky headers, cells, and loading placeholders share column widths.                                                                                           |
| Nested rows       | TanStack `getSubRows` + `MacawTableRowExpander`. Control `expanded` to persist it.                                                                                                                                                        |
| Full-width rows   | `renderFullWidthRow(row)` returns spanning content; return `null`/`undefined` for ordinary cells. `getRowHeight(record)` sets a minimum height (default 40px).                                                                            |
| Rich cells        | `customTextOverflow` globally or per column; otherwise content truncates to one line. Custom headers need a readable string `id`.                                                                                                         |
| Row emphasis      | `getRowTone`: `brand` or `subtle`. Selection and `highlightedRowIds` take precedence. Pair tint with meaningful text or controls.                                                                                                         |

Hover anywhere in a header row to reveal the resize dividers for that row.

## State and navigation

Pass TanStack options through `useMacawTable`, including controlled `state`,
`initialState`, and change callbacks. Omit uncontrolled state keys rather than
setting them to `undefined`.

For server results, use `manualPagination`, `manualSorting`, and `manualFiltering`,
provide `rowCount` or `pageCount`, and control the matching state/callbacks. If
only the next page is known, set `pageCount: -1` on the table and pass
`hasNextPage` to `MacawTablePagination` to hide the total and control Next.
Use `controlDataAttributes` to pass custom `data-*` attributes to both arrows. Reset
`pageIndex` when server search, filters, or sorting change. Applications own fetching,
URL/localStorage persistence, saved views, permissions, and destructive actions.

Column menus respect `enableSortingRemoval` and per-column filtering capabilities.
When using `onFilterColumn`, set `enableColumnFilter: false` on columns your
application cannot filter. The callback runs after the menu closes and should open
a control that takes focus.

Use real links in primary cells for routing, modifier keys, copying URLs, and
open-in-new-tab. `onRowClick(record, event)` also supports Enter on a focused row;
`onRowAuxClick` exposes native auxiliary clicks. `isRowClickable` excludes rows.
Links, controls, editable content, portals, and `data-table-interactive` elements
do not activate the row.

## Scrolling and feedback

| State              | Configuration                                                                                                                                                                                                                                                                             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Standard scrolling | Horizontal overflow stays inside the table; `height` bounds vertical scrolling.                                                                                                                                                                                                           |
| Virtual scrolling  | `virtualized` with `height` (default `24rem`) or `customScrollParent`. Measured heights, stable keys, sticky headers, and a synchronized pointer-only top scrollbar.                                                                                                                      |
| Infinite results   | `hasMore` + `onLoadMore`, with `manualPagination` or no pagination row model. Automatically loads near the end; the visible Load more button supports keyboard access and retries. Requests deduplicate per row count/loading cycle and pause while busy, disabled, or in an error state. |
| Initial loading    | `isLoading`; `loadingRowCount` defaults to five. Placeholders never reach record callbacks.                                                                                                                                                                                               |
| Refresh            | `isValidating` retains rows and overlays progress without layout shift. Infinite tables can append skeletons; `hideSkeletonsWhileValidating` suppresses them.                                                                                                                             |
| Empty / error      | `emptyState`, `errorState`, `noColumnsState`. Errors take precedence; hidden columns remain recoverable through the separate picker.                                                                                                                                                      |
| Disabled           | Pass `disabled` to the table, toolbar, and pagination. Custom controls must also reflect their disabled state.                                                                                                                                                                            |

Use `loadMoreButtonProps` to set `data-*` attributes on the native Load more
button, for example `loadMoreButtonProps={{ 'data-testid': 'load-more-items' }}`.
The table still owns the button label, disabled state, and click handler.

The built-in scroll region is keyboard-focusable and named “`label` scroll area”.
For a virtual table inside a bounded parent, `height="100%"` uses one native scroll
region with a sticky header and a bottom scrollbar. It loads pages automatically
on scroll and resize without a Load more button.
With `customScrollParent`, the supplied element owns both axes and replaces the
built-in scroll region and top scrollbar. Give it bounded dimensions, `overflow: auto`,
`role="region"`, an accessible name, and `tabIndex={0}`. Busy states and column
movement are announced. Semantic tokens support light and dark themes.

## DataGridV2 migration

Publish Macaw and bump the consumer's pinned version before migrating an adapter.
This is not a blind import replacement: retain the app's server state, native links,
saved columns, permissions, and bulk-operation safeguards.

| DataGridV2                                                          | Macaw equivalent                                                                 |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `DataGrid.Table` / `DataGrid`                                       | `MacawTable` + required accessible `label`                                       |
| `DataGrid.Header` / `DataGrid.Pagination`                           | `MacawTableToolbar` / `MacawTablePagination`                                     |
| Existing instance, `ColumnDef`, helper wrappers                     | Reuse native TanStack v8 definitions; retain app-specific formatting/state hooks |
| `customPageSizeOptions` / pagination `onNextTrigger`                | `pageSizeOptions` / `nextPageAction`                                             |
| `to`, `onClick`, middle-click emulation                             | Primary-cell links, `onRowClick`, `onRowAuxClick`                                |
| `getCellHeight` / `highlightedIds`                                  | `getRowHeight` / `highlightedRowIds`                                             |
| `withCustomTextOverflow` / `meta.customTextOverflow`                | `customTextOverflow` / `columnOptions[id].customTextOverflow`                    |
| `meta.fill` / `meta.columnActions`                                  | `columnOptions[id].fill` / `.renderHeaderActions`                                |
| `createColumnHeaderActions`                                         | `enableColumnActions`, `onFilterColumn`, or a custom header                      |
| `isInfinite`, `hasMore`, table `onNextTrigger`                      | `hasMore` + `onLoadMore`; virtualization is independent                          |
| `showDividerByDefault` / sticky selection                           | `showColumnDividers` / explicit `columnPinning.left: ['select']`                 |
| `DataGridRowExpander`                                               | `MacawTableRowExpander`                                                          |
| `actions`, `endActions`, `bulkActions`, `selectedRows`              | Toolbar slots with the same names                                                |
| Bulk delete permissions/limits, persistence, URL/time/filter models | Application-owned controls and state                                             |

`isRowClickable`, `getRowTone`, `renderFullWidthRow`, `customScrollParent`, and
`virtualized` retain their contracts. See the colocated stories for grouped/pinned
columns, expandable rows, server pagination, infinite loading, and narrow layouts.
