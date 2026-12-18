import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { CaretLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';

import { cn } from '../../utils/cn';
import type { IconComponent } from '../../utils/icon-types';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import { TooltipProvider } from '../Tooltip';

export interface PaginationLabels {
  /** Accessible name and tooltip for the previous-page icon. */
  previous?: string;
  /** Accessible name and tooltip for the next-page icon. */
  next?: string;
  /** Visible summary when the total is unknown. */
  page?: (page: number) => string;
  /** Visible summary when the total is known. */
  summary?: (page: number, pageCount: number) => string;
}

type PaginationBaseProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children'> & {
  /** Current page, starting at 1. Clamped to the available pages for display. */
  page: number;
  /** Control height: sm=24px (default), md=32px. */
  size?: 'sm' | 'md';
  /** Prevent all navigation, for example while the next page is loading. */
  disabled?: boolean;
  /** Translate visible labels and accessible page names together. */
  labels?: PaginationLabels;
  /** Replace the unavailable next control with a cursor-loading or limit action. */
  nextPageAction?: ReactNode;
  controlDataAttributes?: Record<`data-${string}`, string | number | boolean>;
};

export type PaginationProps = PaginationBaseProps &
  (
    | {
        /** Total number of pages. Zero pages renders nothing. */
        pageCount: number;
        hasNextPage?: never;
      }
    | {
        /** Omit the count when the server only reports whether more pages exist. */
        pageCount?: never;
        hasNextPage: boolean;
      }
  ) &
  (
    | {
        /** In-place pagination. The host owns data fetching and the current page. */
        onPageChange: (page: number) => void;
        getPageHref?: never;
      }
    | {
        /** Native link navigation, including open-in-new-tab and modifier clicks. */
        getPageHref: (page: number) => string;
        onPageChange?: never;
      }
  );

const defaultLabels = {
  previous: 'Previous page',
  next: 'Next page',
  page: (page: number) => `Page ${page}`,
  summary: (page: number, pageCount: number) => `Page ${page} of ${pageCount}`,
};

const PaginationAction = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<'button'>
>(({ disabled, 'aria-disabled': ariaDisabled, ...props }, ref) => {
  const isDisabled =
    disabled || ariaDisabled === true || ariaDisabled === 'true';
  return (
    <button
      {...props}
      ref={ref}
      type="button"
      aria-disabled={isDisabled || undefined}
      tabIndex={isDisabled ? -1 : props.tabIndex}
    />
  );
});
PaginationAction.displayName = 'PaginationAction';

export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  (
    {
      page: requestedPage,
      pageCount: requestedPageCount,
      hasNextPage,
      onPageChange,
      getPageHref,
      size = 'sm',
      disabled = false,
      labels,
      nextPageAction,
      controlDataAttributes,
      className,
      'aria-label': ariaLabel = 'Pagination',
      ...props
    },
    ref
  ) => {
    const pageCount =
      requestedPageCount === undefined
        ? undefined
        : Number.isFinite(requestedPageCount)
          ? Math.min(
              Number.MAX_SAFE_INTEGER,
              Math.max(0, Math.floor(requestedPageCount))
            )
          : 0;
    const page = Number.isFinite(requestedPage)
      ? Math.min(
          pageCount ?? Number.MAX_SAFE_INTEGER,
          Math.max(1, Math.floor(requestedPage))
        )
      : 1;
    const hasMorePages =
      pageCount === undefined ? hasNextPage === true : page < pageCount;
    const previousLabel = labels?.previous ?? defaultLabels.previous;
    const nextLabel = labels?.next ?? defaultLabels.next;
    const pageLabel = labels?.page ?? defaultLabels.page;
    const summaryLabel = labels?.summary ?? defaultLabels.summary;
    if (pageCount === 0) return null;

    function renderControl(target: number, label: string, icon: IconComponent) {
      const isUnavailableNextPage = target > page && !hasMorePages;
      const isDisabled =
        disabled ||
        target < 1 ||
        target > Number.MAX_SAFE_INTEGER ||
        isUnavailableNextPage;
      const controlElement = getPageHref ? (
        !isDisabled ? (
          <a href={getPageHref(target)} />
        ) : undefined
      ) : (
        <PaginationAction />
      );
      return (
        <IconButton
          {...controlDataAttributes}
          size={size}
          color="secondary"
          variant="outlined"
          disabled={isDisabled}
          icon={icon}
          iconWeight="regular"
          iconClassName="rtl:rotate-180"
          label={label}
          tooltipProps={{ disableHoverableContent: false }}
          asChild={Boolean(controlElement)}
          className={cn(
            'shadow-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus motion-reduce:transition-none',
            isDisabled
              ? 'cursor-default'
              : 'hover:bg-brand-subtle active:bg-brand-subtle-hover'
          )}
          onClick={
            getPageHref
              ? undefined
              : (event: MouseEvent<HTMLButtonElement>) => {
                  if (isDisabled) {
                    event.preventDefault();
                    return;
                  }
                  onPageChange?.(target);
                }
          }
        >
          {controlElement}
        </IconButton>
      );
    }

    return (
      <TooltipProvider>
        <nav
          {...props}
          ref={ref}
          aria-label={ariaLabel}
          className={cn(
            'flex w-full min-w-0 max-w-full items-center justify-end gap-space-2',
            className
          )}
        >
          <Text
            as="span"
            variant={size}
            className="min-w-0 break-words text-end tabular-nums text-secondary"
          >
            {pageCount === undefined
              ? pageLabel(page)
              : summaryLabel(page, pageCount)}
          </Text>
          <ul className="m-0 flex shrink-0 list-none items-center gap-space-2 p-0">
            <li className="flex shrink-0">
              {renderControl(page - 1, previousLabel, CaretLeftIcon)}
            </li>
            <li className="flex shrink-0">
              {nextPageAction != null && !hasMorePages ? (
                <div
                  inert={disabled || undefined}
                  aria-disabled={disabled || undefined}
                >
                  {nextPageAction}
                </div>
              ) : (
                renderControl(page + 1, nextLabel, CaretRightIcon)
              )}
            </li>
          </ul>
        </nav>
      </TooltipProvider>
    );
  }
);

Pagination.displayName = 'Pagination';
