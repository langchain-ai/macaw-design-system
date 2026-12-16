import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  Fragment,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type ReactNode,
} from 'react';

import { flushSync } from 'react-dom';

import { DotsThreeIcon } from '@phosphor-icons/react/dist/ssr/DotsThree';
import { TooltipProvider } from '@radix-ui/react-tooltip';

import { cn } from '../../utils/cn';
import type { IconComponent } from '../../utils/icon-types';
import { mergeRefs } from '../../utils/merge-refs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { IconButton } from '../IconButton';
import type { LinkProps } from '../Link';
import { Text } from '../Text';
import { Tooltip, type TooltipProps } from '../Tooltip';
import {
  fitTrail,
  MIN_CURRENT_PAGE_WIDTH,
  NO_FOLD,
  type TrailFold,
} from './fitTrail';

type BreadcrumbProps = ComponentPropsWithoutRef<'nav'> & {
  separator?: ReactNode;
  /** Cap labels at 148px instead of 200px. The consuming layout chooses when. */
  condensed?: boolean;
  /**
   * Fit one line by collapsing instead of scrolling. Earlier pages fold into a
   * "…" menu from the start, then the current page truncates from its start,
   * then the trail hides while staying mounted. Earlier pages never truncate.
   * The trail measures the width its container gives it, so that width can't
   * depend on the trail.
   */
  collapse?: boolean;
  labels?: {
    /**
     * Accessible name for the "…" button, whose tooltip lists the folded
     * pages. Defaults to "Hidden pages".
     */
    hiddenPages?: string;
  };
};

type BreadcrumbLinkProps = LinkProps;

type BreadcrumbPageProps = ComponentPropsWithoutRef<'span'> & {
  leftDecorator?: IconComponent;
};

/** How a page shows in the "…" menu and its tooltip once it folds. */
type FoldedRow = { menu: ReactNode; title: ReactNode };

/**
 * Each page writes its folded row here, so the menu and tooltip can list pages
 * that render inside the consumer's own components.
 */
const createFoldedRows = () => {
  const rows = new Map<string, FoldedRow>();
  const listeners = new Set<() => void>();
  let version = 0;
  const emit = () => {
    version += 1;
    for (const listener of listeners) listener();
  };
  return {
    get: (id: string) => rows.get(id),
    set: (id: string, row: FoldedRow) => {
      rows.set(id, row);
      emit();
    },
    delete: (id: string) => {
      rows.delete(id);
      emit();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getVersion: () => version,
  };
};

type FoldedRows = ReturnType<typeof createFoldedRows>;

type TrailState = TrailFold & {
  /** Page ids in the order they render. */
  order: string[];
  /** The id of the child each page renders in, in the same order. */
  slots: string[];
  /** The current page's natural width. */
  currentWidth: number;
};

const NO_TRAIL: TrailState = {
  ...NO_FOLD,
  order: [],
  slots: [],
  currentWidth: 0,
};

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

const sameTrail = (a: TrailState, b: TrailState) =>
  a.folded === b.folded &&
  a.truncate === b.truncate &&
  a.hidden === b.hidden &&
  a.currentWidth === b.currentWidth &&
  sameIds(a.order, b.order) &&
  sameIds(a.slots, b.slots);

const BreadcrumbContext = createContext<{
  condensed: boolean;
  hasTooltipProvider: boolean;
  collapse: boolean;
  /** Null outside a `Breadcrumb`, where links and pages render on their own. */
  rows: FoldedRows | null;
  trail: TrailState;
  separator: ReactNode;
}>({
  condensed: false,
  hasTooltipProvider: false,
  collapse: false,
  rows: null,
  trail: NO_TRAIL,
  separator: null,
});

const horizontalPadding = (element: HTMLElement) => {
  const style = getComputedStyle(element);
  return (
    (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
  );
};

/**
 * A page is each link or page frame, or a whole child that renders neither,
 * such as static text or a `Skeleton`, but not one that renders nothing.
 */
const readPages = (list: HTMLElement) =>
  [
    ...list.querySelectorAll<HTMLElement>(':scope > [data-breadcrumb-slot]'),
  ].flatMap((slot) => {
    const frames = [
      ...slot.querySelectorAll<HTMLElement>('[data-breadcrumb-page]'),
    ];
    if (
      !frames.length &&
      !slot.querySelector(':scope > [data-breadcrumb-label]')?.hasChildNodes()
    ) {
      return [];
    }
    return (frames.length ? frames : [slot]).flatMap((frame) => {
      const id = frame.dataset.breadcrumbPage ?? frame.dataset.breadcrumbSlot;
      const label = frame.querySelector<HTMLElement>(
        ':scope > [data-breadcrumb-label]'
      );
      return id && label ? [{ id, slot, frame, label }] : [];
    });
  });

/**
 * A truncating label's natural width, from what its clipped content
 * overflows. The extra pixel covers rounding in the integer scroll widths, so
 * a fit that truncated doesn't measure as fitting and flip back and forth.
 */
const naturalWidth = (label: HTMLElement) => {
  let overflow = 0;
  for (const element of [label, ...label.querySelectorAll('*')]) {
    overflow = Math.max(overflow, element.scrollWidth - element.clientWidth);
  }
  return label.getBoundingClientRect().width + overflow + 1;
};

/**
 * Picks the fold from the trail's width and each page's natural width. A
 * folded page stays laid out, invisible and out of flow, so it still measures.
 * Content a child renders beside its pages, such as a badge, counts toward the
 * child's last page, so they fold together.
 */
const measureTrail = (
  nav: HTMLElement,
  list: HTMLElement,
  state: TrailState,
  collapse: boolean
): TrailState => {
  const pages = readPages(list);
  const order = pages.map((page) => page.id);
  const slots = pages.map((page) => page.slot.dataset.breadcrumbSlot ?? '');
  const current = pages.at(-1);
  if (!collapse || !current) return { ...NO_TRAIL, order, slots };
  const widths = pages.map((page) => page.label.getBoundingClientRect().width);
  const currentWidth = state.truncate
    ? naturalWidth(current.label)
    : widths[widths.length - 1];
  widths[widths.length - 1] = currentWidth;
  pages.forEach((page, index) => {
    if (page.frame === page.slot || pages[index + 1]?.slot === page.slot) {
      return;
    }
    // Folded pages are out of flow, so only shown ones take up the child.
    const shown = pages.reduce(
      (sum, other, otherIndex) =>
        other.slot === page.slot && otherIndex >= state.folded
          ? sum + other.frame.getBoundingClientRect().width
          : sum,
      0
    );
    const content = page.slot.querySelector(':scope > [data-breadcrumb-label]');
    widths[index] += Math.max(
      0,
      (content?.getBoundingClientRect().width ?? 0) - shown
    );
  });
  // Every page after the first carries the separator before it.
  const joined = pages[1];
  const joint = joined
    ? joined.frame.getBoundingClientRect().width -
      joined.label.getBoundingClientRect().width
    : 0;
  const ellipsis =
    list
      .querySelector(':scope > [data-breadcrumb-ellipsis]')
      ?.getBoundingClientRect().width ?? 0;
  return {
    ...fitTrail({
      available: nav.clientWidth - horizontalPadding(nav),
      widths,
      ellipsis,
      joint,
    }),
    order,
    slots,
    currentWidth,
  };
};

function SlashSeparator() {
  return (
    <svg
      aria-hidden="true"
      width={10}
      height={10}
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M7 22 17 2"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Where a page sits in the trail, and the frame props that place it. */
function useTrailPage(id: string) {
  const { collapse, trail, separator } = useContext(BreadcrumbContext);
  const index = trail.order.indexOf(id);
  const folded = index >= 0 && index < trail.folded;
  const last = index >= 0 && index === trail.order.length - 1;
  const truncating = trail.truncate && last;
  return {
    last,
    separator: index > 0 && (
      <span
        aria-hidden="true"
        className="mx-space-1 flex shrink-0 items-center text-xxs text-quaternary"
      >
        {separator}
      </span>
    ),
    className: cn(
      'flex min-w-0 shrink-0 items-center',
      // Collapsing measures each page at its full width.
      !collapse && 'max-w-full',
      folded && 'invisible absolute w-max',
      truncating && 'shrink'
    ),
    style: truncating
      ? { minWidth: Math.min(trail.currentWidth, MIN_CURRENT_PAGE_WIDTH) }
      : undefined,
  };
}

function useFoldedRow(id: string, row: FoldedRow) {
  const { rows } = useContext(BreadcrumbContext);
  useLayoutEffect(() => {
    if (!rows) return;
    rows.set(id, row);
    return () => rows.delete(id);
  });
}

/** Wraps a link or page in its trail frame inside a `Breadcrumb`. */
function TrailFrame({
  id,
  row,
  children,
}: {
  id: string;
  row: FoldedRow;
  children: ReactNode;
}) {
  const page = useTrailPage(id);
  useFoldedRow(id, row);
  return (
    <span
      data-breadcrumb-page={id}
      className={page.className}
      style={page.style}
    >
      {page.separator}
      <span data-breadcrumb-label className="flex min-w-0">
        {children}
      </span>
    </span>
  );
}

/** One child of `Breadcrumb`, which is a page itself when it holds no link or page. */
function TrailSlot({ child, last }: { child: ReactNode; last: boolean }) {
  const id = useId();
  const { collapse, trail } = useContext(BreadcrumbContext);
  const page = useTrailPage(id);
  useFoldedRow(id, {
    menu: (
      <DropdownMenuItem disabled size="sm">
        {child}
      </DropdownMenuItem>
    ),
    title: child,
  });
  const isPage = trail.order.includes(id);
  // Content beside the child's pages folds away with the last of them.
  const lastPage = trail.slots.lastIndexOf(id);
  const folded = lastPage >= 0 && lastPage < trail.folded;
  return (
    <li
      data-breadcrumb-slot={id}
      className={cn(
        isPage
          ? page.className
          : [
              'flex min-w-0 items-center',
              !collapse && 'max-w-full',
              // The current page truncates inside the last child.
              last && trail.truncate ? 'shrink' : 'shrink-0',
              folded && 'invisible absolute w-max',
            ]
      )}
      style={isPage ? page.style : undefined}
    >
      {isPage && page.separator}
      <span data-breadcrumb-label className="flex min-w-0">
        {child}
      </span>
    </li>
  );
}

function FoldedMenuRows({ rows, ids }: { rows: FoldedRows; ids: string[] }) {
  useSyncExternalStore(rows.subscribe, rows.getVersion);
  return ids.map((id) => <Fragment key={id}>{rows.get(id)?.menu}</Fragment>);
}

function FoldedTitle({ rows, ids }: { rows: FoldedRows; ids: string[] }) {
  useSyncExternalStore(rows.subscribe, rows.getVersion);
  return (
    <Text variant="sm" className="text-primary">
      {ids.map((id, index) => (
        <Fragment key={id}>
          {index > 0 && ' / '}
          {rows.get(id)?.title}
        </Fragment>
      ))}
    </Text>
  );
}

const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  (
    {
      children,
      className,
      separator = <SlashSeparator />,
      condensed = false,
      collapse = false,
      labels,
      ...props
    },
    ref
  ) => {
    const items = Children.toArray(children).filter((item) => item !== '');
    const navRef = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLOListElement>(null);
    const [rows] = useState(createFoldedRows);
    const [scrollable, setScrollable] = useState(false);
    const [trail, setTrail] = useState(NO_TRAIL);
    const trailRef = useRef(trail);

    useLayoutEffect(() => {
      const list = listRef.current;
      if (!list || collapse) {
        setScrollable(false);
        return;
      }
      const measure = () => setScrollable(list.scrollWidth > list.clientWidth);
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(list);
      for (const item of list.children) observer.observe(item);
      return () => observer.disconnect();
    }, [children, condensed, collapse]);

    const refit = useCallback(() => {
      const nav = navRef.current;
      const list = listRef.current;
      if (!nav || !list) return;
      const next = measureTrail(nav, list, trailRef.current, collapse);
      if (sameTrail(next, trailRef.current)) return;
      trailRef.current = next;
      setTrail(next);
    }, [collapse]);

    // A new fold changes widths, so the trail measures again until it settles,
    // all before paint.
    useLayoutEffect(refit, [trail, refit]);

    useLayoutEffect(() => {
      const nav = navRef.current;
      const list = listRef.current;
      if (!nav || !list) return;
      const resizeObserver = collapse
        ? new ResizeObserver(() => flushSync(refit))
        : null;
      const observeLabels = () => {
        if (!resizeObserver) return;
        for (const element of list.querySelectorAll(
          '[data-breadcrumb-label], [data-breadcrumb-ellipsis]'
        ))
          resizeObserver.observe(element);
      };
      // Pages can come and go, or the current page can be renamed while it
      // truncates, without anything resizing.
      const mutationObserver = new MutationObserver(() => {
        observeLabels();
        flushSync(refit);
      });
      mutationObserver.observe(list, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      if (!resizeObserver) return () => mutationObserver.disconnect();

      resizeObserver.observe(nav);
      observeLabels();
      // A font change can change widths without resizing the nav.
      const fonts = nav.ownerDocument.fonts;
      let active = true;
      const refitOnFonts = () => {
        if (active) refit();
      };
      void fonts?.ready.then(refitOnFonts);
      fonts?.addEventListener('loadingdone', refitOnFonts);
      return () => {
        active = false;
        mutationObserver.disconnect();
        resizeObserver.disconnect();
        fonts?.removeEventListener('loadingdone', refitOnFonts);
      };
    }, [collapse, refit]);

    if (!items.length) return null;

    const foldedIds = trail.order.slice(0, trail.folded);

    return (
      <BreadcrumbContext.Provider
        value={{
          condensed,
          hasTooltipProvider: true,
          collapse,
          rows,
          trail,
          separator,
        }}
      >
        <TooltipProvider>
          <nav
            ref={mergeRefs([ref, navRef])}
            aria-label="Breadcrumb"
            className={cn('min-w-0', collapse && 'flex', className)}
            {...props}
          >
            <ol
              ref={listRef}
              role="list"
              tabIndex={scrollable ? 0 : -1}
              className={cn(
                'flex flex-nowrap items-center rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
                collapse
                  ? [
                      'relative w-max max-w-full overflow-hidden',
                      trail.hidden && 'invisible',
                    ]
                  : 'overflow-x-auto'
              )}
            >
              {collapse && (
                <li
                  data-breadcrumb-ellipsis
                  className={cn(
                    'flex shrink-0 items-center',
                    trail.folded === 0 && 'invisible absolute w-max'
                  )}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <IconButton
                        icon={DotsThreeIcon}
                        label={labels?.hiddenPages ?? 'Hidden pages'}
                        size="xs"
                        variant="plain"
                        color="secondary"
                        tooltipProps={{
                          side: 'bottom',
                          title: <FoldedTitle rows={rows} ids={foldedIds} />,
                        }}
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-w-72">
                      <FoldedMenuRows rows={rows} ids={foldedIds} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              )}
              {items.map((item, index) => (
                <TrailSlot
                  key={
                    typeof item === 'object' && 'key' in item ? item.key : index
                  }
                  child={item}
                  last={index === items.length - 1}
                />
              ))}
            </ol>
          </nav>
        </TooltipProvider>
      </BreadcrumbContext.Provider>
    );
  }
);
Breadcrumb.displayName = 'Breadcrumb';

function useBreadcrumbLabel(children: ReactNode, { fromStart = false } = {}) {
  const { condensed, collapse } = useContext(BreadcrumbContext);
  const [label, labelRef] = useState<HTMLElement | null>(null);
  const [text, setText] = useState('');
  const [clipped, setClipped] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    if (!label) return;
    let active = true;
    function measure() {
      if (!active || !label) return;
      const isClipped = label.scrollWidth > label.clientWidth;
      setText(label.textContent ?? '');
      setClipped(isClipped);
      if (!isClipped) setOpen(false);
    }

    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(label);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(label, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    // A font change can change scrollWidth without changing the capped width.
    const fonts = label.ownerDocument.fonts;
    void fonts?.ready.then(measure);
    fonts?.addEventListener('loadingdone', measure);
    return () => {
      active = false;
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      fonts?.removeEventListener('loadingdone', measure);
    };
  }, [label, children, condensed, collapse]);

  return {
    labelRef,
    clipped,
    labelClassName: cn(
      'min-w-0 truncate',
      // Collapsing folds whole pages instead of capping their names.
      !collapse && (condensed ? 'max-w-37' : 'max-w-50'),
      // Right to left puts the ellipsis first, and the inner span keeps the
      // text left to right.
      fromStart && '[direction:rtl] text-left'
    ),
    labelChildren: fromStart ? <span dir="ltr">{children}</span> : children,
    tooltipProps: {
      // Keep the trigger mounted when clipping changes, preserving keyboard focus.
      title: (
        <Text variant="sm" className="text-primary">
          {text}
        </Text>
      ),
      open: clipped && open,
      onOpenChange: (nextOpen: boolean) => setOpen(clipped && nextOpen),
    },
  };
}

function BreadcrumbTooltip(props: TooltipProps) {
  const { hasTooltipProvider } = useContext(BreadcrumbContext);
  const tooltip = <Tooltip {...props} />;
  // Exported links/pages also work on their own, without an application provider.
  return hasTooltipProvider ? (
    tooltip
  ) : (
    <TooltipProvider>{tooltip}</TooltipProvider>
  );
}

function scrollCrumbIntoView(event: FocusEvent<HTMLElement>) {
  if (!event.defaultPrevented) {
    event.currentTarget.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }
}

const BreadcrumbLink = forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(
  (
    {
      children,
      className,
      as,
      leftDecorator: LeftIcon,
      rightDecorator: RightIcon,
      iconWeight = 'regular',
      variant = 'sm',
      ...props
    },
    ref
  ) => {
    const { collapse, rows } = useContext(BreadcrumbContext);
    const id = useId();
    const { last } = useTrailPage(id);
    const ariaCurrent = props['aria-current'] ?? as?.props['aria-current'];
    const current = ariaCurrent === 'page' || (ariaCurrent == null && last);
    const { labelRef, labelClassName, labelChildren, clipped, tooltipProps } =
      useBreadcrumbLabel(children, { fromStart: collapse && current });
    const content = (
      <>
        {LeftIcon && (
          <LeftIcon
            aria-hidden
            size={12}
            weight={iconWeight}
            className="shrink-0"
          />
        )}
        <Text
          ref={labelRef}
          as="span"
          variant={variant}
          weight="semibold"
          className={labelClassName}
        >
          {labelChildren}
        </Text>
        {RightIcon && (
          <RightIcon
            aria-hidden
            size={12}
            weight={iconWeight}
            className="shrink-0"
          />
        )}
      </>
    );
    const linkProps = {
      ...props,
      ref,
      // Browsers skip the focus scroll while any sliver of a link shows, so a
      // mostly clipped link would stay clipped.
      onFocus: (event: FocusEvent<HTMLAnchorElement>) => {
        const asOnFocus = as?.props.onFocus;
        if (typeof asOnFocus === 'function') asOnFocus(event);
        props.onFocus?.(event);
        scrollCrumbIntoView(event);
      },
      className: cn(
        'inline-flex min-w-0 items-center gap-space-1 rounded-sm hover:underline underline-offset-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus text-quaternary',
        as?.props.className,
        className
      ),
      children: content,
    };
    const link = (
      <BreadcrumbTooltip {...tooltipProps}>
        {current ? (
          <span
            aria-current="page"
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            id={props.id}
            tabIndex={clipped ? 0 : -1}
            onFocus={scrollCrumbIntoView}
            className={cn(
              'inline-flex min-w-0 items-center gap-space-1 rounded-sm text-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
              as?.props.className,
              className
            )}
          >
            {content}
          </span>
        ) : as ? (
          cloneElement(as, linkProps)
        ) : (
          <a {...linkProps} />
        )}
      </BreadcrumbTooltip>
    );
    if (!rows) return link;

    const rowProps = {
      ...props,
      className: cn('gap-space-2 no-underline', as?.props.className, className),
      children: (
        <>
          {LeftIcon && (
            <LeftIcon
              aria-hidden
              size={14}
              weight={iconWeight}
              className="shrink-0 text-icon-secondary"
            />
          )}
          <span className="line-clamp-2 wrap-anywhere">{children}</span>
        </>
      ),
    };
    return (
      <TrailFrame
        id={id}
        row={{
          menu: current ? (
            <DropdownMenuItem disabled size="sm">
              <span className="line-clamp-2 wrap-anywhere">{children}</span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem asChild size="sm">
              {as ? cloneElement(as, rowProps) : <a {...rowProps} />}
            </DropdownMenuItem>
          ),
          title: children,
        }}
      >
        {link}
      </TrailFrame>
    );
  }
);
BreadcrumbLink.displayName = 'BreadcrumbLink';

const BreadcrumbPage = forwardRef<HTMLSpanElement, BreadcrumbPageProps>(
  (
    {
      children,
      className,
      leftDecorator: LeftIcon,
      tabIndex,
      onFocus,
      ...props
    },
    ref
  ) => {
    const { collapse, rows } = useContext(BreadcrumbContext);
    const id = useId();
    const { labelRef, labelClassName, labelChildren, clipped, tooltipProps } =
      useBreadcrumbLabel(children, { fromStart: collapse });
    const page = (
      <BreadcrumbTooltip {...tooltipProps}>
        <span
          ref={ref}
          aria-current="page"
          tabIndex={tabIndex ?? (clipped ? 0 : -1)}
          onFocus={(event) => {
            onFocus?.(event);
            scrollCrumbIntoView(event);
          }}
          className={cn(
            'inline-flex min-w-0 items-center gap-space-1 rounded-sm text-secondary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
            className
          )}
          {...props}
        >
          {LeftIcon && (
            <LeftIcon
              aria-hidden
              size={12}
              weight="regular"
              className="shrink-0"
            />
          )}
          <Text
            ref={labelRef}
            as="span"
            variant="sm"
            weight="semibold"
            className={labelClassName}
          >
            {labelChildren}
          </Text>
        </span>
      </BreadcrumbTooltip>
    );
    if (!rows) return page;
    return (
      <TrailFrame
        id={id}
        row={{
          // A folded page is an unavailable ancestor, not the current page.
          menu: (
            <DropdownMenuItem disabled size="sm">
              <span className="line-clamp-2 wrap-anywhere">{children}</span>
            </DropdownMenuItem>
          ),
          title: children,
        }}
      >
        {page}
      </TrailFrame>
    );
  }
);
BreadcrumbPage.displayName = 'BreadcrumbPage';

export { Breadcrumb, BreadcrumbLink, BreadcrumbPage };
export type { BreadcrumbProps, BreadcrumbLinkProps, BreadcrumbPageProps };
