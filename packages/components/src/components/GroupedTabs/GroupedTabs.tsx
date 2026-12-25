import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { cn } from '../../utils/cn';
import { CONTROL_SIZES, type ControlSize } from '../../utils/componentSizes';
import {
  type DataAttributes,
  pickDataAttributes,
} from '../../utils/dataAttributes';
import type { IconComponent, IconWeight } from '../../utils/icon-types';
import { Text } from '../Text';
import type { TooltipProps } from '../Tooltip';
import { Tooltip } from '../Tooltip';

type GroupedTabsSize = Exclude<ControlSize, 'lg'>;

export interface GroupedTabOption<T> {
  display?: ReactNode | ((isActive: boolean) => ReactNode);
  value: T;
  disabled?: boolean;
  tooltip?: string | ReactNode;
  tooltipProps?: Omit<TooltipProps, 'children' | 'title'>;
  icon?: IconComponent;
  iconWeight?: IconWeight;
  leftDecorator?: ReactNode;
  rightDecorator?: ReactNode;
  className?: string;
  textClassName?: string;
  'aria-label'?: string;
}

export type GroupedTabsProps<T extends string | number> = {
  value: T;
  onChange: (value: T) => void;
  options: readonly GroupedTabOption<T>[];
  className?: string;
  /** Exact outer group height: xs=20px, sm=24px, md=32px. */
  size?: GroupedTabsSize;
  disabled?: boolean;
  tooltip?: string | ReactNode;
  selectionClassName?: string;
  /** Optional class for the indicator (e.g. to override top/height for custom margins) */
  indicatorClassName?: string;
} & DataAttributes;

export const GroupedTabs = <T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = 'sm',
  disabled,
  tooltip,
  selectionClassName,
  indicatorClassName,
  ...rest
}: GroupedTabsProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [clipState, setClipState] = useState<{
    path: string;
    isFirst: boolean;
    shouldAnimate: boolean;
  }>({ path: '', isFirst: true, shouldAnimate: false });
  const activeIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value]
  );

  const updateClipState = useCallback(
    (
      container: HTMLDivElement,
      activeButton: HTMLButtonElement,
      shouldAnimate: boolean
    ) => {
      const roundValue = size === 'xs' ? '1px' : size === 'sm' ? '2px' : '4px';

      let top: number;
      let bottom: number;
      let left: number;
      let right: number;

      if (activeButton.offsetParent === container) {
        top = activeButton.offsetTop;
        left = activeButton.offsetLeft;
        bottom = container.clientHeight - top - activeButton.offsetHeight;
        right = container.clientWidth - left - activeButton.offsetWidth;
      } else {
        const containerRect = container.getBoundingClientRect();
        const buttonRect = activeButton.getBoundingClientRect();
        const scaleX =
          container.offsetWidth > 0 && containerRect.width > 0
            ? containerRect.width / container.offsetWidth
            : 1;
        const scaleY =
          container.offsetHeight > 0 && containerRect.height > 0
            ? containerRect.height / container.offsetHeight
            : 1;

        const roundPx = (px: number) => Math.round(px * 100) / 100;
        top = roundPx(
          (buttonRect.top - containerRect.top) / scaleY - container.clientTop
        );
        bottom = roundPx(
          (containerRect.bottom - buttonRect.bottom) / scaleY -
            container.clientTop
        );
        left = roundPx(
          (buttonRect.left - containerRect.left) / scaleX - container.clientLeft
        );
        right = roundPx(
          (containerRect.right - buttonRect.right) / scaleX -
            container.clientLeft
        );
      }

      const path = `inset(${top}px ${right}px ${bottom}px ${left}px round ${roundValue})`;
      setClipState((prev) =>
        prev.path === path
          ? prev
          : {
              path,
              isFirst: false,
              shouldAnimate: shouldAnimate && !prev.isFirst,
            }
      );
    },
    [size]
  );

  useEffect(() => {
    const container = containerRef.current;
    const activeButton = buttonRefs.current[activeIndex];
    if (!activeButton || !container) return;

    updateClipState(container, activeButton, true);

    const observer = new ResizeObserver(() =>
      updateClipState(container, activeButton, false)
    );
    observer.observe(container);
    observer.observe(activeButton);

    return () => observer.disconnect();
  }, [activeIndex, updateClipState, value]);

  const isActive = (option: GroupedTabOption<T>) => option.value === value;
  return (
    <Tooltip title={tooltip}>
      <div
        {...pickDataAttributes(rest)}
        ref={containerRef}
        className={cn(
          'relative box-border flex w-fit border border-subtle bg-surface-level-1 dark:border-muted',
          CONTROL_SIZES[size].heightClassName,
          size === 'md' ? 'p-0.5' : 'p-px',
          size === 'xs' ? 'gap-px' : 'gap-0.5',
          size === 'xs'
            ? 'rounded-[2px]'
            : size === 'sm'
              ? 'rounded-[3px]'
              : 'rounded-sm',
          className
        )}
      >
        {/* Clip-path animated background indicator */}
        {clipState.path && (
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 bg-surface-level-4',
              selectionClassName,
              indicatorClassName
            )}
            style={{
              clipPath: clipState.path,
              transition: clipState.shouldAnimate
                ? 'clip-path 0.25s ease-out, background-color 0.25s ease-out'
                : 'none',
            }}
          />
        )}

        {options.map((option, idx) => (
          <Tooltip
            key={option.value}
            title={option.tooltip}
            {...option.tooltipProps}
          >
            {/* eslint-disable-next-line react/forbid-elements */}
            <button
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              type="button"
              aria-label={option['aria-label']}
              aria-pressed={isActive(option)}
              onClick={() => onChange(option.value)}
              disabled={option.disabled || disabled}
              className={cn(
                'relative flex h-full items-center gap-space-1',
                'transition-colors duration-fast',
                {
                  'rounded-xs px-space-1': size === 'xs',
                  'rounded-xs px-space-2': size === 'sm',
                  'rounded-sm px-space-2': size === 'md',
                },
                {
                  'text-primary': isActive(option),
                  'text-secondary hover:bg-surface-level-1-hover':
                    !isActive(option),
                },
                (option.disabled || disabled) &&
                  'text-disabled hover:bg-transparent',
                option.className
              )}
            >
              {option.icon && (
                <option.icon
                  aria-hidden
                  className={size === 'xs' ? 'size-3' : 'size-4'}
                  weight={option.iconWeight}
                />
              )}
              {option.leftDecorator}
              {option.display &&
                (typeof option.display === 'function' ? (
                  option.display(isActive(option))
                ) : (
                  <Text
                    variant={size === 'xs' ? 'xs' : 'sm'}
                    className={cn('font-medium', option.textClassName)}
                  >
                    {option.display}
                  </Text>
                ))}
              {option.rightDecorator}
            </button>
          </Tooltip>
        ))}
      </div>
    </Tooltip>
  );
};
