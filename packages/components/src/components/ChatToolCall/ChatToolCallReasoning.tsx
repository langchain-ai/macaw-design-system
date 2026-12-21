import {
  type ReactNode,
  type UIEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { LightbulbIcon } from '@phosphor-icons/react/dist/ssr/Lightbulb';

import { cn } from '../../utils/cn';
import { prefersReducedMotion } from '../../utils/prefersReducedMotion';
import { Button } from '../Button';
import type { ChatStateStatus } from '../ChatState';
import { Text } from '../Text';
import { ChatToolCallAccordion } from './ChatToolCallAccordion';
import { useReportToGroup } from './ChatToolCallGroupContext';
import { ChatToolCallIcon } from './ChatToolCallIcon';
import { ChatToolCallRowStatus } from './ChatToolCallRowStatus';
import { ChatToolCallStatusRow } from './ChatToolCallStatusRow';

import thinkingStyles from '../ThinkingState/ThinkingState.module.css';
import styles from './ChatToolCallReasoning.module.css';

export interface ChatToolCallReasoningProps {
  /** Only content intentionally disclosed by the host; never raw hidden model reasoning. */
  children: ReactNode;
  variant?: 'default' | 'simple';
  /** Simple row inspection; the host owns navigation, panes, and permissions. */
  onInspect?: () => void;
  /** Tooltip and accessible action label for Simple row inspection. */
  inspectLabel?: string;
  /** Use a duration once done, e.g. `Thought for ${formatChatDuration(ms)}`. */
  label?: string;
  status?: ChatStateStatus;
  elapsedMs?: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * Open the details while `status` is `streaming` and close them when it
   * ends, so the reader can watch the reasoning arrive. Once the reader opens
   * or closes the details, their choice sticks. Ignored when `expanded` is
   * controlled; replaces `defaultExpanded`.
   */
  expandWhileStreaming?: boolean;
  /**
   * Show the details in a short window that follows streamed text and offers
   * **Show all** afterwards, for chat where reasoning shouldn't push the
   * answer down.
   */
  limitHeight?: boolean;
}

export function ChatToolCallReasoning({
  children,
  variant = 'default',
  onInspect,
  inspectLabel,
  label = 'Reasoning summary',
  status = 'completed',
  elapsedMs,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  expandWhileStreaming = false,
  limitHeight = false,
}: ChatToolCallReasoningProps) {
  const inGroup = useReportToGroup({ status });
  const [readerChoice, setReaderChoice] = useState<boolean>();
  const followsStream = expandWhileStreaming && expanded === undefined;
  // In a group, the header carries the running indicator, so the label stays
  // still like a running tool row's.
  const shimmer = status === 'streaming' && !inGroup;
  const heading = (
    <span className="inline-flex min-w-0 items-center gap-space-2">
      <ChatToolCallIcon>
        <LightbulbIcon size={12} weight="regular" />
      </ChatToolCallIcon>
      <Text
        as="span"
        variant="xs"
        weight="medium"
        // Streaming reasoning shimmers like ThinkingState's active label.
        color={shimmer ? undefined : 'secondary'}
        className={cn('min-w-0 truncate', shimmer && thinkingStyles.shimmer)}
      >
        {label}
      </Text>
    </span>
  );
  const state = (
    <ChatToolCallRowStatus
      status={status}
      elapsedMs={elapsedMs}
      inGroup={inGroup}
    />
  );

  if (variant === 'simple') {
    return (
      <ChatToolCallStatusRow
        groupLabel={label}
        heading={heading}
        status={state}
        onInspect={onInspect}
        inspectLabel={inspectLabel}
      />
    );
  }

  return (
    <ChatToolCallAccordion
      groupLabel={label}
      triggerLabel={label}
      detailsLabel={`${label} details`}
      heading={heading}
      status={state}
      expanded={
        followsStream ? (readerChoice ?? status === 'streaming') : expanded
      }
      defaultExpanded={defaultExpanded}
      onExpandedChange={(next) => {
        if (followsStream) setReaderChoice(next);
        onExpandedChange?.(next);
      }}
      detailsClassName="pl-space-1 break-words [overflow-wrap:anywhere]"
    >
      {children == null || children === false ? (
        children
      ) : (
        <ReasoningBody
          streaming={status === 'streaming'}
          label={label}
          limitHeight={limitHeight}
        >
          {children}
        </ReasoningBody>
      )}
    </ChatToolCallAccordion>
  );
}

function ReasoningBody({
  streaming,
  label,
  limitHeight,
  children,
}: {
  streaming: boolean;
  label: string;
  limitHeight: boolean;
  children: ReactNode;
}) {
  const viewportId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const showAllRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const tailRef = useRef(0);
  const [overflowing, setOverflowing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [holdsFocus, setHoldsFocus] = useState(false);
  const [settling, setSettling] = useState(false);
  const capped = limitHeight && (streaming || !showAll);
  // A reader who scrolled back mid-stream keeps a scrollable window at their
  // place until they press Show all, so the text they are reading stays put.
  const [heldPlace, setHeldPlace] = useState(false);
  const scrollable = limitHeight && (streaming || heldPlace);
  const cappedHeight = useRef(0);
  const pointerDown = useRef(false);
  const settleTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  // Eases between the capped and full heights; inline max-height overrides
  // the cap class until the transition settles.
  const toggleShowAll = () => {
    const viewport = viewportRef.current;
    const next = !showAll;
    setShowAll(next);
    setHeldPlace(false);
    if (!viewport || prefersReducedMotion()) return;
    window.clearTimeout(settleTimer.current);
    const from = viewport.clientHeight;
    const to = next ? viewport.scrollHeight : cappedHeight.current || from;
    viewport.style.maxHeight = `${from}px`;
    void viewport.offsetHeight;
    viewport.style.maxHeight = `${to}px`;
    setSettling(true);
    const seconds =
      Number.parseFloat(getComputedStyle(viewport).transitionDuration) || 0;
    if (!next) setOverflowing(true);
    settleTimer.current = window.setTimeout(
      () => {
        settleTimer.current = 0;
        viewport.style.maxHeight = '';
        setSettling(false);
        measureLatest.current();
      },
      seconds * 1000 + 50
    );
  };

  const measure = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // Mid-toggle heights misreport overflow, so the toggle sets it instead.
    if (!settleTimer.current) {
      // Measured against the cap, so an expanded body that now fits drops
      // Show less instead of offering to collapse it.
      if (capped) {
        const clipped = viewport.scrollHeight > viewport.clientHeight + 1;
        if (clipped) cappedHeight.current = viewport.clientHeight;
        setOverflowing(clipped);
      } else {
        const exceeds =
          cappedHeight.current > 0 &&
          viewport.scrollHeight > cappedHeight.current + 1;
        setOverflowing(exceeds);
        if (!exceeds) setShowAll(false);
      }
    }
    if (!capped || !streaming || !followRef.current) return;
    const top = viewport.scrollHeight - viewport.clientHeight;
    if (typeof viewport.scrollTo !== 'function') viewport.scrollTop = top;
    else if (prefersReducedMotion()) viewport.scrollTo({ top });
    else viewport.scrollTo({ top, behavior: 'smooth' });
  };
  const measureLatest = useRef(measure);
  measureLatest.current = measure;

  // New text re-renders the body; measure and follow it before paint.
  useLayoutEffect(() => {
    measureLatest.current();
  });

  // Content can also grow without a render, e.g. images or highlighted code.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => measureLatest.current());
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!limitHeight || streaming) {
      followRef.current = true;
      tailRef.current = 0;
      setHeldPlace(false);
      return;
    }
    if (!viewport) return;
    const active = document.activeElement;
    // A focused link would end up clipped below the cap, so it keeps the
    // window scrollable like a reader who scrolled back.
    const focusInText = active !== viewport && viewport.contains(active);
    if (
      (!followRef.current || focusInText) &&
      viewport.scrollHeight > viewport.clientHeight + 1
    ) {
      setHeldPlace(true);
      return;
    }
    if (document.activeElement === viewport) {
      showAllRef.current?.focus({ preventScroll: true });
    }
    // An instant scroll cancels a smooth follow that is still running.
    if (typeof viewport.scrollTo === 'function') {
      viewport.scrollTo({ top: 0, behavior: 'instant' });
    } else viewport.scrollTop = 0;
  }, [limitHeight, streaming]);

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    if (!streaming || !limitHeight) return;
    const viewport = event.currentTarget;
    // Following scrolls smoothly and can land after more text arrives, so only
    // scrolling above the last followed position counts as the reader's.
    if (viewport.scrollTop < tailRef.current - 1) followRef.current = false;
    if (
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <
      8
    ) {
      followRef.current = true;
    }
    if (followRef.current) tailRef.current = viewport.scrollTop;
  };

  return (
    <div className="flex min-w-0 gap-space-2">
      <span aria-hidden="true" className="flex w-3 shrink-0 justify-center">
        <span className="border-l border-subtle" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-space-1">
        {/* The fade masks the viewport, so its focus ring is drawn here. */}
        <div className="w-full min-w-0 rounded-sm has-[>:focus-visible]:ring-2 has-[>:focus-visible]:ring-inset has-[>:focus-visible]:ring-focus">
          <div
            ref={viewportRef}
            id={viewportId}
            data-capped={capped || undefined}
            onScroll={onScroll}
            onFocus={(event) => {
              if (event.target === event.currentTarget) {
                setHoldsFocus(true);
                return;
              }
              // Tabbing to a link below the cap would scroll the clipped
              // preview, so it shows everything instead. A click focuses a
              // link the reader can already see, so it doesn't.
              if (pointerDown.current) return;
              if (!scrollable && !showAll && overflowing) toggleShowAll();
            }}
            onPointerDown={() => {
              pointerDown.current = true;
              // The release can land outside the viewport, e.g. after a drag
              // to select text.
              const release = () => {
                pointerDown.current = false;
                window.removeEventListener('pointerup', release, true);
                window.removeEventListener('pointercancel', release, true);
              };
              window.addEventListener('pointerup', release, true);
              window.addEventListener('pointercancel', release, true);
            }}
            onBlur={(event) => {
              if (event.target === event.currentTarget) setHoldsFocus(false);
            }}
            // A tab stop lets keyboard users scroll it. It stays until focus
            // leaves, so focus survives the stream end.
            {...((scrollable && overflowing) || holdsFocus
              ? { tabIndex: 0, role: 'group', 'aria-label': `${label} text` }
              : {})}
            className={cn(
              styles.window,
              'w-full min-w-0 text-xs leading-5 text-secondary focus-visible:outline-hidden',
              capped && 'max-h-36',
              scrollable
                ? 'overflow-y-auto'
                : (capped || settling) && 'overflow-hidden',
              streaming && scrollable && overflowing && 'overscroll-contain',
              capped && overflowing && scrollable && styles.fadeTop,
              capped && overflowing && !streaming && styles.fadeBottom
            )}
          >
            <div ref={contentRef} className="min-w-0">
              {children}
            </div>
          </div>
        </div>
        {!streaming && overflowing && (
          <Button
            type="button"
            variant="plain"
            color="secondary"
            size="xs"
            className="-ml-space-1"
            ref={showAllRef}
            aria-expanded={showAll}
            aria-controls={viewportId}
            aria-label={`${showAll ? 'Show less' : 'Show all'} of ${label}`}
            onClick={toggleShowAll}
          >
            {showAll ? 'Show less' : 'Show all'}
          </Button>
        )}
      </div>
    </div>
  );
}
