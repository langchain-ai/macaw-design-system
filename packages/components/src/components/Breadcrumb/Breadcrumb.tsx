import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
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

const BreadcrumbContext = createContext({
  condensed: false,
  hasTooltipProvider: false,
  collapse: false,
});

/** Set inside the "…" menu, where folded pages render as menu rows. */
const BreadcrumbMenuContext = createContext(false);

type CollapseState = TrailFold & {
  /** The current page's natural width, kept while it truncates. */
  currentWidth: number;
  /** The text of the current page that width belongs to. */
  currentText: string;
};

const NO_COLLAPSE: CollapseState = {
  ...NO_FOLD,
  currentWidth: 0,
  currentText: '',
};

const sameCollapse = (a: CollapseState, b: CollapseState) =>
  a.folded === b.folded &&
  a.truncate === b.truncate &&
  a.hidden === b.hidden &&
  a.currentWidth === b.currentWidth &&
  a.currentText === b.currentText;

const horizontalPadding = (element: HTMLElement) => {
  const style = getComputedStyle(element);
  return (
    (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
  );
};

/**
 * Picks the fold from the trail's width and each item's natural width. A
 * folded item stays laid out, invisible and out of flow, so it still measures.
 * While the current page truncates, its natural width comes from the last
 * measure, and a new current page first renders untruncated to be measured.
 */
const measureCollapse = (
  nav: HTMLElement,
  list: HTMLElement,
  state: CollapseState
): CollapseState => {
  const items = [
    ...list.querySelectorAll<HTMLElement>(
      ':scope > li > [data-breadcrumb-item]'
    ),
  ];
  const current = items.at(-1);
  if (!current) return NO_COLLAPSE;
  const currentText = current.textContent ?? '';
  if (state.truncate && currentText !== state.currentText) {
    return { ...state, truncate: false, hidden: false };
  }
  const widths = items.map((item) => item.getBoundingClientRect().width);
  if (state.truncate) widths[widths.length - 1] = state.currentWidth;
  const currentWidth = widths[widths.length - 1];
  const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
  const separator =
    list.querySelector('[data-breadcrumb-separator]')?.getBoundingClientRect()
      .width ?? 0;
  const ellipsis =
    list
      .querySelector(':scope > [data-breadcrumb-ellipsis]')
      ?.getBoundingClientRect().width ?? 0;
  return {
    ...fitTrail({
      available: nav.clientWidth - horizontalPadding(nav),
      widths,
      ellipsis,
      // The list's gap before the separator and the item's gap after it.
      joint: separator + gap * 2,
    }),
    currentWidth,
    currentText,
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
    const [scrollable, setScrollable] = useState(false);
    const [collapseState, setCollapseState] = useState(NO_COLLAPSE);
    const collapseStateRef = useRef(collapseState);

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
      const next = measureCollapse(nav, list, collapseStateRef.current);
      if (sameCollapse(next, collapseStateRef.current)) return;
      collapseStateRef.current = next;
      setCollapseState(next);
    }, []);

    // A new fold changes widths, so the trail measures again until it settles,
    // all before paint.
    useLayoutEffect(() => {
      if (collapse) refit();
    }, [collapse, collapseState, refit]);

    useLayoutEffect(() => {
      const nav = navRef.current;
      const list = listRef.current;
      if (!collapse || !nav || !list) return;
      const observeItems = () => {
        for (const item of list.querySelectorAll(
          '[data-breadcrumb-item], [data-breadcrumb-ellipsis]'
        ))
          resizeObserver.observe(item);
      };
      const resizeObserver = new ResizeObserver(() => flushSync(refit));
      resizeObserver.observe(nav);
      observeItems();
      // Pages can come and go, or the current page can be renamed while it
      // truncates, without anything resizing.
      const mutationObserver = new MutationObserver(() => {
        observeItems();
        flushSync(refit);
      });
      mutationObserver.observe(list, {
        childList: true,
        characterData: true,
        subtree: true,
      });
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
        resizeObserver.disconnect();
        mutationObserver.disconnect();
        fonts?.removeEventListener('loadingdone', refitOnFonts);
      };
    }, [collapse, refit]);

    if (!items.length) return null;

    const { folded, truncate, hidden, currentWidth } = collapse
      ? collapseState
      : NO_COLLAPSE;
    const lastIndex = items.length - 1;
    const foldedItems = items.slice(0, folded);
    const itemKey = (item: (typeof items)[number], index: number) =>
      typeof item === 'object' && 'key' in item ? item.key : index;
    const separatorElement = (
      <span
        aria-hidden="true"
        data-breadcrumb-separator
        className="flex shrink-0 items-center text-xxs text-quaternary"
      >
        {separator}
      </span>
    );

    return (
      <BreadcrumbContext.Provider
        value={{ condensed, hasTooltipProvider: true, collapse }}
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
                'flex flex-nowrap items-center gap-space-1 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
                collapse
                  ? [
                      'relative w-max max-w-full overflow-hidden',
                      hidden && 'invisible',
                    ]
                  : 'overflow-x-auto'
              )}
            >
              {collapse && (
                <li
                  data-breadcrumb-ellipsis
                  className={cn(
                    'flex shrink-0 items-center',
                    folded === 0 && 'invisible absolute w-max'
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
                          title: (
                            <Text variant="sm" className="text-primary">
                              {foldedItems.map((item, index) => (
                                <Fragment key={itemKey(item, index)}>
                                  {index > 0 && ' / '}
                                  {isValidElement<{ children?: ReactNode }>(
                                    item
                                  )
                                    ? item.props.children
                                    : item}
                                </Fragment>
                              ))}
                            </Text>
                          ),
                        }}
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-w-72">
                      <BreadcrumbMenuContext.Provider value>
                        {foldedItems.map((item, index) =>
                          isValidElement(item) &&
                          item.type === BreadcrumbLink ? (
                            item
                          ) : (
                            <DropdownMenuItem
                              key={itemKey(item, index)}
                              disabled
                              size="sm"
                            >
                              {item}
                            </DropdownMenuItem>
                          )
                        )}
                      </BreadcrumbMenuContext.Provider>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              )}
              {items.map((item, index) => {
                const isFolded = index < folded;
                const isTruncating = truncate && index === lastIndex;
                return (
                  <li
                    key={itemKey(item, index)}
                    className={cn(
                      'flex min-w-0 shrink-0 items-center gap-space-1',
                      // Collapsing measures each page at its full width.
                      !collapse && 'max-w-full',
                      isFolded && 'invisible absolute w-max',
                      isTruncating && 'shrink'
                    )}
                    style={
                      isTruncating
                        ? {
                            minWidth: Math.min(
                              currentWidth,
                              MIN_CURRENT_PAGE_WIDTH
                            ),
                          }
                        : undefined
                    }
                  >
                    {(index > 0 || folded > 0) && separatorElement}
                    {/* Measured apart from its separator. */}
                    <span data-breadcrumb-item className="flex min-w-0">
                      {item}
                    </span>
                  </li>
                );
              })}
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
  const labelRef = useRef<HTMLElement>(null);
  const [text, setText] = useState('');
  const [clipped, setClipped] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const label = labelRef.current;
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
  }, [children, condensed, collapse]);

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

const BreadcrumbLink = forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(
  (
    {
      children,
      className,
      as,
      leftDecorator: LeftIcon,
      rightDecorator: RightIcon,
      iconWeight = 'regular',
      variant = 'xs',
      ...props
    },
    ref
  ) => {
    const { labelRef, labelClassName, tooltipProps } =
      useBreadcrumbLabel(children);
    const inMenu = useContext(BreadcrumbMenuContext);

    if (inMenu) {
      const rowProps = {
        ...props,
        ref,
        className: cn(
          'gap-space-2 no-underline',
          as?.props.className,
          className
        ),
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
        <DropdownMenuItem asChild size="sm">
          {as ? cloneElement(as, rowProps) : <a {...rowProps} />}
        </DropdownMenuItem>
      );
    }

    const linkProps = {
      ...props,
      ref,
      // Browsers skip the focus scroll while any sliver of a link shows, so a
      // mostly clipped link would stay clipped.
      onFocus: (event: FocusEvent<HTMLAnchorElement>) => {
        const asOnFocus = as?.props.onFocus;
        if (typeof asOnFocus === 'function') asOnFocus(event);
        props.onFocus?.(event);
        if (!event.defaultPrevented) {
          event.currentTarget.scrollIntoView({
            block: 'nearest',
            inline: 'nearest',
          });
        }
      },
      className: cn(
        'inline-flex min-w-0 items-center gap-space-1 rounded-sm text-quaternary hover:underline underline-offset-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
        as?.props.className,
        className
      ),
      children: (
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
            weight="medium"
            className={labelClassName}
          >
            {children}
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
      ),
    };

    return (
      <BreadcrumbTooltip {...tooltipProps}>
        {as ? cloneElement(as, linkProps) : <a {...linkProps} />}
      </BreadcrumbTooltip>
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
    const { collapse } = useContext(BreadcrumbContext);
    const inMenu = useContext(BreadcrumbMenuContext);
    const { labelRef, labelClassName, labelChildren, clipped, tooltipProps } =
      useBreadcrumbLabel(children, { fromStart: collapse });
    // A folded page in the menu is an unavailable ancestor, not the current page.
    if (inMenu) {
      return (
        <span ref={ref} className="line-clamp-2 wrap-anywhere">
          {children}
        </span>
      );
    }
    return (
      <BreadcrumbTooltip {...tooltipProps}>
        <span
          ref={ref}
          aria-current="page"
          tabIndex={tabIndex ?? (clipped ? 0 : -1)}
          onFocus={(event) => {
            onFocus?.(event);
            if (!event.defaultPrevented) {
              event.currentTarget.scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
              });
            }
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
            variant="xs"
            weight="medium"
            className={labelClassName}
          >
            {labelChildren}
          </Text>
        </span>
      </BreadcrumbTooltip>
    );
  }
);
BreadcrumbPage.displayName = 'BreadcrumbPage';

export { Breadcrumb, BreadcrumbLink, BreadcrumbPage };
export type { BreadcrumbProps, BreadcrumbLinkProps, BreadcrumbPageProps };
