import type { ReactNode } from 'react';
import { useState } from 'react';

import { CheckCircleIcon } from '@phosphor-icons/react/dist/ssr/CheckCircle';
import { ExclamationMarkIcon } from '@phosphor-icons/react/dist/ssr/ExclamationMark';
import { InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { WarningIcon } from '@phosphor-icons/react/dist/ssr/Warning';

import { XIcon } from '../../icons/PaddedPhosphorIcons';
import { cn } from '../../utils/cn';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Text } from '../Text';

export type BannerIntent = 'warning' | 'info' | 'success' | 'error' | 'neutral';

/** `md` pads the row; `sm` is a 32px row that grows only when its text wraps. */
export type BannerSize = 'sm' | 'md';

/**
 * The surface the banner sits on. `tinted` drops the border and darkens the
 * light-mode fill at reduced opacity, so the banner reads on a gray app shell.
 */
export type BannerSurface = 'plain' | 'tinted';

export type BannerProps = {
  title?: string;
  children?: ReactNode;
  dismissible?: boolean;
  className?: string;
  intent?: BannerIntent;
  shadow?: boolean;
  onDismiss?: () => void;
  icon?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  size?: BannerSize;
  surface?: BannerSurface;
};

export const Banner = ({
  title,
  children,
  dismissible = false,
  className,
  intent = 'warning',
  shadow = false,
  onDismiss,
  icon,
  action,
  flush = false,
  size = 'md',
  surface = 'plain',
}: BannerProps) => {
  const tinted = surface === 'tinted';
  const [show, setShow] = useState(true);

  const renderIcon = () => {
    if (icon !== undefined) {
      return icon;
    }
    switch (intent) {
      case 'warning':
        return (
          <Icon
            icon={WarningIcon}
            weight="fill"
            size="md"
            className="text-warning-secondary"
          />
        );
      case 'info':
        return (
          <Icon
            icon={InfoIcon}
            weight="fill"
            size="md"
            className="text-brand-100 dark:text-brand-600"
          />
        );
      case 'success':
        return (
          <Icon
            icon={CheckCircleIcon}
            weight="fill"
            size="md"
            className="text-success-secondary"
          />
        );
      case 'error':
        return (
          <Icon
            icon={ExclamationMarkIcon}
            weight="regular"
            size="md"
            className="text-error-secondary"
          />
        );
      case 'neutral':
        return (
          <Icon
            icon={InfoIcon}
            weight="fill"
            size="md"
            className="text-tertiary"
          />
        );
      default:
        return null;
    }
  };

  const titleElement =
    title == null ? null : (
      <Text
        as="span"
        variant="sm"
        weight="medium"
        color="primary"
        className={cn(
          'whitespace-normal break-words',
          children != null && 'mr-space-2'
        )}
      >
        {title}
      </Text>
    );

  const contentElement =
    children == null ? null : typeof children === 'string' ? (
      <Text
        as="span"
        variant="sm"
        weight="normal"
        color="secondary"
        className="whitespace-normal break-words"
      >
        {children}
      </Text>
    ) : (
      children
    );

  const iconElement = renderIcon();

  const dismissButton = dismissible ? (
    <IconButton
      color="secondary"
      variant="plain"
      icon={XIcon}
      label="Close"
      className="shrink-0 self-center text-secondary hover:bg-transparent dark:hover:bg-transparent"
      onClick={() => {
        setShow(false);
        onDismiss?.();
      }}
    />
  ) : null;

  if (!show) return null;
  return (
    <div
      className={cn(
        'm-0 flex items-center gap-space-2 border border-transparent text-sm',
        size === 'md' && 'px-space-4 py-space-3',
        size === 'sm' && 'min-h-8 px-space-3',
        shadow && 'shadow-lg',
        intent === 'warning' &&
          (tinted ? 'bg-warning-subtle/70 dark:bg-warning' : 'bg-warning'),
        intent === 'info' &&
          (tinted
            ? 'bg-brand-subtle-hover/70 dark:bg-brand-subtle'
            : 'bg-brand-subtle-gradient'),
        intent === 'success' &&
          (tinted ? 'bg-success-subtle/70 dark:bg-success' : 'bg-success'),
        intent === 'error' &&
          (tinted ? 'bg-error-subtle/70 dark:bg-error' : 'bg-error'),
        intent === 'neutral' && 'bg-elevated',
        intent === 'neutral' && !tinted && !flush && 'border-default',
        !flush && 'rounded-md',
        className
      )}
    >
      {iconElement != null && (
        <div className="mr-space-1 flex shrink-0 items-center">
          {iconElement}
        </div>
      )}
      <Text
        as="div"
        variant="sm"
        className={cn('min-w-0 flex-1', size === 'sm' && 'py-space-1')}
      >
        {titleElement}
        {contentElement}
      </Text>
      {action ? (
        <div className="flex shrink-0 items-center">{action}</div>
      ) : null}
      {dismissButton}
    </div>
  );
};
