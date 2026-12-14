import { vi } from 'vitest';

import { ErrorReporterContext } from '../../contexts/ErrorReporterContext';
import { render, screen } from '../../test-utils';
import { ErrorBoundary } from '../ErrorBoundary';

const BrokenComponent = () => {
  throw new Error('render failed');
};

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the React error through the configured reporter', () => {
    const reportError = vi.fn();
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    render(
      <ErrorReporterContext.Provider value={reportError}>
        <ErrorBoundary fallback={() => 'Could not load content'}>
          <BrokenComponent />
        </ErrorBoundary>
      </ErrorReporterContext.Provider>,
      { withProviders: false }
    );

    expect(screen.getByText('Could not load content')).toBeVisible();
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'render failed' }),
      expect.objectContaining({
        componentStack: expect.stringContaining('BrokenComponent'),
      }),
      { ux_impact: 'blocking' }
    );
    expect(consoleError).not.toHaveBeenCalledWith(
      'ErrorBoundary caught',
      expect.anything(),
      expect.anything()
    );
  });

  it('logs the React component stack when no reporter is configured', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    render(
      <ErrorBoundary fallback={() => 'Could not load content'}>
        <BrokenComponent />
      </ErrorBoundary>,
      { withProviders: false }
    );

    expect(consoleError).toHaveBeenCalledWith(
      'ErrorBoundary caught',
      expect.objectContaining({ message: 'render failed' }),
      {
        source: 'react-error-boundary',
        componentStack: expect.stringContaining('BrokenComponent'),
        route: '/',
      }
    );
  });

  describe('fallback', () => {
    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('renders an element', () => {
      render(
        <ErrorBoundary fallback={<p>Could not load content</p>}>
          <BrokenComponent />
        </ErrorBoundary>,
        { withProviders: false }
      );

      expect(screen.getByText('Could not load content')).toBeVisible();
    });

    it('passes the error to a function', () => {
      render(
        <ErrorBoundary fallback={(error) => <p>{error.message}</p>}>
          <BrokenComponent />
        </ErrorBoundary>,
        { withProviders: false }
      );

      expect(screen.getByText('render failed')).toBeVisible();
    });

    it('receives an Error when a non-Error is thrown', () => {
      const ThrowsString = () => {
        throw 'quota exceeded';
      };
      render(
        <ErrorBoundary fallback={(error) => <p>{error.message}</p>}>
          <ThrowsString />
        </ErrorBoundary>,
        { withProviders: false }
      );

      expect(screen.getByText('quota exceeded')).toBeVisible();
    });

    it('renders nothing when omitted', () => {
      const { container } = render(
        <ErrorBoundary>
          <BrokenComponent />
        </ErrorBoundary>,
        { withProviders: false }
      );

      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('reset', () => {
    let shouldThrow = true;
    const Flaky = () => {
      if (shouldThrow) throw new Error('render failed');
      return <p>Recovered</p>;
    };

    beforeEach(() => {
      shouldThrow = true;
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('runs onReset before retrying', async () => {
      const onReset = vi.fn(() => {
        shouldThrow = false;
      });
      const { user } = render(
        <ErrorBoundary
          onReset={onReset}
          fallback={(_, retry) => <button onClick={retry}>Retry</button>}
        >
          <Flaky />
        </ErrorBoundary>,
        { withProviders: false }
      );

      await user.click(screen.getByRole('button', { name: 'Retry' }));

      expect(onReset).toHaveBeenCalledOnce();
      expect(screen.getByText('Recovered')).toBeVisible();
    });

    it('runs onReset when resetKey changes', () => {
      const onReset = vi.fn(() => {
        shouldThrow = false;
      });
      const { rerender } = render(
        <ErrorBoundary resetKey="a" onReset={onReset} fallback="Failed">
          <Flaky />
        </ErrorBoundary>,
        { withProviders: false }
      );
      expect(screen.getByText('Failed')).toBeVisible();

      rerender(
        <ErrorBoundary resetKey="b" onReset={onReset} fallback="Failed">
          <Flaky />
        </ErrorBoundary>
      );

      expect(onReset).toHaveBeenCalledOnce();
      expect(screen.getByText('Recovered')).toBeVisible();
    });

    it('keeps the fallback when the resetKey change causes the error', () => {
      const onReset = vi.fn();
      shouldThrow = false;
      const { rerender } = render(
        <ErrorBoundary resetKey="a" onReset={onReset} fallback="Failed">
          <Flaky />
        </ErrorBoundary>,
        { withProviders: false }
      );
      expect(screen.getByText('Recovered')).toBeVisible();

      shouldThrow = true;
      rerender(
        <ErrorBoundary resetKey="b" onReset={onReset} fallback="Failed">
          <Flaky />
        </ErrorBoundary>
      );

      expect(screen.getByText('Failed')).toBeVisible();
      expect(onReset).not.toHaveBeenCalled();
    });
  });

  it('reports non-blocking errors without ux_impact', () => {
    const reportError = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <ErrorReporterContext.Provider value={reportError}>
        <ErrorBoundary uxImpact="non-blocking">
          <BrokenComponent />
        </ErrorBoundary>
      </ErrorReporterContext.Provider>,
      { withProviders: false }
    );

    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'render failed' }),
      expect.anything(),
      {}
    );
  });
});
