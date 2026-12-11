import { createElement, type ComponentPropsWithRef, type FC } from 'react';

import { tv, type VariantProps } from 'tailwind-variants/lite';

import type { IconComponent } from '../../utils/icon-types';
import { mergeSlots, type SlotClasses } from '../../utils/merge-slots';

/**
 * Chip style recipe for custom chips. Render icons with `weight="regular"` and `aria-hidden`, put `dir="auto"` on the
 * label, and merge overrides with `mergeSlots`.
 *
 * @example
 * const slot = mergeSlots(chipStyles({ size: 'sm', variant: 'brand' }), classes);
 */
export const chipStyles = tv({
  slots: {
    root: 'box-border inline-flex min-w-0 max-w-full flex-row items-center justify-center gap-space-1 rounded-xs border border-transparent',
    label: 'min-w-0 truncate text-start font-medium tracking-tight',
    icon: 'shrink-0',
  },
  variants: {
    size: {
      xs: {
        root: 'h-4 px-space-1',
        label: 'text-xxs leading-[1.15]',
        icon: 'size-3',
      },
      sm: {
        root: 'h-5 px-space-1',
        label: 'text-xs leading-tight',
        icon: 'size-3',
      },
      md: {
        root: 'h-6 px-space-2',
        label: 'text-xs leading-tight',
        icon: 'size-4',
      },
    },
    variant: {
      brand: { root: 'bg-brand-subtle text-brand-primary' },
      neutral: { root: 'bg-surface-level-3 text-secondary' },
      success: { root: 'bg-success-subtle text-success-secondary' },
      error: { root: 'bg-error-subtle text-error-secondary' },
      warning: { root: 'bg-warning-subtle text-warning-secondary' },
      subtle: { root: 'border-subtle bg-surface-level-1 text-primary' },
      accent: { root: 'bg-ls-acid-50 text-ls-acid-700 dark:bg-ls-acid-200' },
    },
  },
  defaultVariants: { size: 'sm', variant: 'neutral' },
});

export type ChipVariants = VariantProps<typeof chipStyles>;
/** Chip height tier. */
export type ChipSize = NonNullable<ChipVariants['size']>;
/** Chip color role. */
export type ChipVariant = NonNullable<ChipVariants['variant']>;
/** Per-slot class overrides for Chip. */
export type ChipClasses = SlotClasses<typeof chipStyles.slots>;

export interface ChipProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'className'
> {
  /** Color role. Default `neutral`. `accent` highlights; not a status. */
  variant?: ChipVariant;
  /** `xs` 16px, `sm` 20px (default), `md` 24px. Sets text and icon size. */
  size?: ChipSize;
  /** Decorative icon at the inline start. Hidden from assistive tech. */
  startIcon?: IconComponent;
  /** Decorative icon at the inline end. Hidden from assistive tech. */
  endIcon?: IconComponent;
  /** Slot overrides. Use `icon` only for edge cases; size comes from `size`. */
  classes?: ChipClasses;
}

/**
 * Display-only label for an item's status, category, or metadata. One to three words.
 *
 * Don't use for:
 * - Actions or navigation: `Button` or `Link`; `chipStyles` for the look.
 * - Filters or selection: toggle button or `Checkbox`.
 * - Removable values: Chip plus a labeled remove `IconButton`.
 * - Alerts: `Banner` or toast.
 *
 * `accent` highlights; it isn't a status. One or two per item.
 *
 * @example <Chip variant="error" startIcon={WarningCircleIcon}>Failed</Chip>
 */
export const Chip: FC<ChipProps> = ({
  size = 'sm',
  variant = 'neutral',
  classes,
  startIcon,
  endIcon,
  children,
  ...rest
}) => {
  const slot = mergeSlots(chipStyles({ size, variant }), classes);

  const iconProps = {
    weight: 'regular',
    className: slot('icon'),
    'aria-hidden': true,
  } as const;

  return (
    <span {...rest} className={slot('root')}>
      {startIcon && createElement(startIcon, iconProps)}
      <span dir="auto" className={slot('label')}>
        {children}
      </span>
      {endIcon && createElement(endIcon, iconProps)}
    </span>
  );
};
