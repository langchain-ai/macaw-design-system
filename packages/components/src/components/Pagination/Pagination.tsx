import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type MouseEvent,
} from 'react';

import { CaretLeftIcon } from '@phosphor-icons/react/dist/ssr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';

import { cn } from '../../utils/cn';
import type { IconComponent } from '../../utils/icon-types';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import { TooltipProvider } from '../Tooltip';

export interface PaginationLabels {
  /** Accessible name and tooltip for the previous-page icon. */
  previous?: string;
  /** Accessible name and tooltip for the next-page icon. */
  next?: string;
  /** Page name; also the visible summary when the total is unknown. */
  page?: (page: number) => string;
  /** Compact summary when the total is known. */
  summary?: (page: number, pageCount: number) => string;
}

type PaginationBaseProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children'> & {
  /** Current page, starting at 1. Clamped to the available pages for display. */
  page: number;
  /** Control height: sm=24px, md=32px. */
  size?: 'sm' | 'md';
  /** Prevent all navigation, for example while the next page is loading. */
  disabled?: boolean;
  /** Translate visible labels and accessible page names together. */
  labels?: PaginationLabels;
};

export type PaginationProps = PaginationBaseProps &
  (
    | {
        /** Total number of pages. Zero pages renders nothing. */
        pageCount: number;
        hasNextPage?: never;
        /** Numbered pages adapt to a compact summary when space is limited. */
        variant?: 'numbered' | 'compact';
      }
    | {
        /** Omit the count when the server only reports whether more pages exist. */
        pageCount?: never;
        hasNextPage: boolean;
        /** Unknown totals always use compact pagination. */
        variant?: 'compact';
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

type PageItem = number | 'start-ellipsis' | 'end-ellipsis';

function getPageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const nearStart = page <= 4;
  const nearEnd = page >= pageCount - 3;
  const start = nearStart ? 2 : nearEnd ? pageCount - 4 : page - 1;
  const end = nearStart ? 5 : nearEnd ? pageCount - 1 : page + 1;
  const items: PageItem[] = [1];

  if (start > 2) items.push('start-ellipsis');
  for (let number = start; number <= end; number++) items.push(number);
  if (end < pageCount - 1) items.push('end-ellipsis');
  items.push(pageCount);

  return items;
}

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
      variant = 'numbered',
      size = 'md',
      disabled = false,
      labels,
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
    const showPageNumbers = variant === 'numbered' && pageCount !== undefined;
    const hasMorePages =
      pageCount === undefined ? hasNextPage === true : page < pageCount;
    const previousLabel = labels?.previous ?? defaultLabels.previous;
    const nextLabel = labels?.next ?? defaultLabels.next;
    const pageLabel = labels?.page ?? defaultLabels.page;
    const summaryLabel = labels?.summary ?? defaultLabels.summary;
    const numberedClasses =
      (pageCount ?? 0) < 1_000
        ? { page: '@xs/pagination:flex', summary: '@xs/pagination:hidden' }
        : (pageCount ?? 0) < 100_000_000
          ? { page: '@3xl/pagination:flex', summary: '@3xl/pagination:hidden' }
          : {
              page: '@6xl/pagination:flex',
              summary: '@6xl/pagination:hidden',
            };
    if (pageCount === 0) return null;

    function renderControl(
      target: number,
      label: string,
      icon?: IconComponent
    ) {
      const isUnavailableNextPage = target > page && !hasMorePages;
      const isDisabled =
        disabled ||
        target < 1 ||
        target > Number.MAX_SAFE_INTEGER ||
        isUnavailableNextPage;
      const isCurrent = !icon && target === page;
      const controlElement = getPageHref ? (
        !isDisabled ? (
          <a href={getPageHref(target)} />
        ) : undefined
      ) : (
        <PaginationAction />
      );
      const controlProps = {
        size,
        color: 'secondary' as const,
        disabled: isDisabled,
        className: cn(
          'shadow-none tabular-nums focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus motion-reduce:transition-none',
          isDisabled && 'cursor-default',
          isDisabled && !isCurrent && 'bg-transparent dark:bg-transparent'
        ),
        onClick: getPageHref
          ? undefined
          : (event: MouseEvent<HTMLButtonElement>) => {
              if (isDisabled) {
                event.preventDefault();
                return;
              }
              if (target !== page) onPageChange?.(target);
            },
      };

      if (icon) {
        return (
          <IconButton
            {...controlProps}
            variant="plain"
            icon={icon}
            iconWeight="regular"
            iconClassName="rtl:rotate-180"
            label={label}
            tooltipProps={{ disableHoverableContent: false }}
            asChild={Boolean(controlElement)}
          >
            {controlElement}
          </IconButton>
        );
      }

      return (
        <Button
          {...controlProps}
          as={controlElement}
          variant={isCurrent ? 'outlined' : 'plain'}
          aria-label={label}
          aria-current={isCurrent ? 'page' : undefined}
          className={cn(
            controlProps.className,
            'px-space-1',
            size === 'sm' ? 'min-w-6' : 'min-w-8',
            isCurrent && 'border-default bg-selected dark:bg-selected',
            isCurrent && !isDisabled && 'text-primary'
          )}
        >
          {String(target)}
        </Button>
      );
    }

    return (
      <TooltipProvider>
        <nav
          {...props}
          ref={ref}
          aria-label={ariaLabel}
          className={cn(
            'min-w-0 max-w-full',
            showPageNumbers ? '@container/pagination w-full' : 'w-fit',
            className
          )}
        >
          <ul className="m-0 flex w-fit max-w-full list-none items-center gap-0 p-space-1">
            <li className="flex shrink-0">
              {renderControl(page - 1, previousLabel, CaretLeftIcon)}
            </li>
            {showPageNumbers &&
              getPageItems(page, pageCount).map((item) => (
                <li
                  key={item}
                  className={cn('hidden shrink-0', numberedClasses.page)}
                  aria-hidden={typeof item === 'string' || undefined}
                >
                  {typeof item === 'number' ? (
                    renderControl(item, pageLabel(item))
                  ) : (
                    <Text
                      as="span"
                      variant={size}
                      className={cn(
                        'flex items-center justify-center text-tertiary',
                        size === 'sm' ? 'size-6' : 'size-8'
                      )}
                    >
                      …
                    </Text>
                  )}
                </li>
              ))}
            <li
              className={cn(
                'flex min-w-0 items-center px-space-1',
                showPageNumbers && numberedClasses.summary
              )}
            >
              <Text
                as="span"
                variant={size}
                className="break-words tabular-nums text-secondary"
              >
                {pageCount === undefined
                  ? pageLabel(page)
                  : summaryLabel(page, pageCount)}
              </Text>
            </li>
            <li className="flex shrink-0">
              {renderControl(page + 1, nextLabel, CaretRightIcon)}
            </li>
          </ul>
        </nav>
      </TooltipProvider>
    );
  }
);

Pagination.displayName = 'Pagination';
