import type { ContextType, ErrorInfo, ReactNode } from 'react';
import { Component } from 'react';

import { ErrorReporterContext } from '../contexts/ErrorReporterContext';

export interface ErrorBoundaryProps {
  children?: ReactNode;
  /** Shown after an error: an element, or a function of the error and `retry`. Omit to render nothing. The function is called, not rendered: put hooks in the component it returns. */
  fallback?: ReactNode | ((error: Error, retry: () => void) => ReactNode);
  /** Clears the error when it changes, e.g. the id of the content shown. */
  resetKey?: unknown;
  /** Runs before the error clears by `retry` or `resetKey`. Pass react-query's `reset` when children use `useSuspenseQuery`, or the failed query throws again. */
  onReset?: () => void;
  /** `non-blocking` when the page stays usable without this content; reported without `ux_impact`. Default `blocking`. */
  uxImpact?: 'blocking' | 'non-blocking';
}

// React passes whatever was thrown; fallbacks and reporters always get an Error.
const toError = (thrown: unknown): Error =>
  thrown instanceof Error
    ? thrown
    : new Error(String(thrown), { cause: thrown });

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches errors thrown while rendering its children, including failed `useSuspenseQuery` fetches, and reports them.
 *
 * Wrap a region that can fail on its own, not every component. With `Suspense`, put the boundary outside so a failure replaces the loading state.
 *
 * Don't use for:
 * - Event handler or async errors: handle them where they happen.
 * - Fetches without suspense: render the query's error state.
 * - Page-level failure or not found: `ErrorState`.
 *
 * @example
 * <ErrorBoundary onReset={reset} uxImpact="non-blocking">
 *   <Suspense fallback={<Skeleton />}><Status /></Suspense>
 * </ErrorBoundary>
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  static contextType = ErrorReporterContext;

  declare context: ContextType<typeof ErrorReporterContext>;

  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(thrown: unknown): ErrorBoundaryState {
    return { error: toError(thrown) };
  }

  componentDidCatch(thrown: unknown, errorInfo: ErrorInfo) {
    const error = toError(thrown);
    const context = {
      source: 'react-error-boundary',
      componentStack: errorInfo.componentStack,
      route:
        typeof window === 'undefined' ? undefined : window.location.pathname,
    };

    if (this.context) {
      this.context(
        error,
        errorInfo,
        this.props.uxImpact === 'non-blocking' ? {} : { ux_impact: 'blocking' }
      );
    } else {
      console.error('ErrorBoundary caught', error, context);
    }
  }

  componentDidUpdate(
    prevProps: ErrorBoundaryProps,
    prevState: ErrorBoundaryState
  ) {
    // Reset after commit rather than during render, so `onReset` runs before children render again.
    // An error caught in this same update is kept.
    if (
      this.state.error &&
      prevState.error &&
      !Object.is(prevProps.resetKey, this.props.resetKey)
    ) {
      this.reset();
    }
  }

  private reset = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { fallback } = this.props;
    return typeof fallback === 'function'
      ? fallback(error, this.reset)
      : (fallback ?? null);
  }
}
