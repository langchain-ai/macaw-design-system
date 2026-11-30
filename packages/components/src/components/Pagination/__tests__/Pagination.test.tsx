import { createRef, useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Pagination } from '../Pagination';

function ControlledPagination() {
  const [page, setPage] = useState(1);
  return <Pagination page={page} pageCount={3} onPageChange={setPage} />;
}

describe('Pagination', () => {
  it('names the navigation and current page while keeping large totals compact', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Pagination
        ref={ref}
        aria-label="Search result pages"
        page={500_000}
        pageCount={1_000_000}
        onPageChange={vi.fn()}
      />
    );
    expect(ref.current).toBe(
      screen.getByRole('navigation', { name: 'Search result pages' })
    );
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 500000' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Page 1000000' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(7);
    for (const ellipsis of screen.getAllByText('…')) {
      expect(ellipsis.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(ellipsis.closest('button, a')).toBeNull();
    }
  });

  it('supports keyboard paging and retains focus at both boundaries', async () => {
    render(<ControlledPagination />);
    const user = userEvent.setup();
    const previous = screen.getByRole('button', { name: 'Previous page' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveFocus();
    await user.tab();
    const secondPage = screen.getByRole('button', { name: 'Page 2' });
    await user.keyboard('{Enter}');
    expect(secondPage).toHaveAttribute('aria-current', 'page');
    expect(secondPage).toHaveFocus();
    const next = screen.getByRole('button', { name: 'Next page' });
    await user.tab();
    await user.tab();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(next).toHaveFocus();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).not.toBeDisabled();
    await user.keyboard('{Enter}');
    await user.click(previous);
    expect(secondPage).toHaveAttribute('aria-current', 'page');
    await user.keyboard('{Enter}');
    expect(previous).toHaveFocus();
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).not.toBeDisabled();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('preserves focus while loading and blocks current or unavailable actions', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Pagination page={2} pageCount={3} onPageChange={onPageChange} />
    );
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await user.tab();
    await user.tab();
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(next).toHaveFocus();
    rerender(
      <Pagination page={2} pageCount={3} onPageChange={onPageChange} disabled />
    );
    expect(next).toHaveFocus();
    await user.keyboard('{Enter} ');
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute('tabindex', '-1');
      await user.click(button);
    }
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('preserves native link behavior and removes disabled destinations', () => {
    const prevented: boolean[] = [];
    const getPageHref = (page: number) => `#page-${page}`;
    const { rerender } = render(
      <Pagination
        page={1}
        pageCount={3}
        getPageHref={getPageHref}
        onClick={(event) => {
          prevented.push(event.defaultPrevented);
          event.preventDefault();
        }}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Previous page' })
    ).toBeDisabled();
    const next = screen.getByRole('link', { name: 'Next page' });
    expect(next).toHaveAttribute('href', '#page-2');
    const current = screen.getByRole('link', { name: 'Page 1' });
    expect(current).toHaveAttribute('href', '#page-1');
    for (const link of [next, current]) {
      fireEvent.click(link);
      fireEvent.click(link, { metaKey: true });
      fireEvent.click(link, { ctrlKey: true });
    }
    expect(prevented).toEqual([false, false, false, false, false, false]);
    rerender(
      <Pagination page={2} pageCount={3} getPageHref={getPageHref} disabled />
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
      expect(button).not.toHaveAttribute('href');
    }
    rerender(
      <Pagination page={2} hasNextPage={false} getPageHref={getPageHref} />
    );
    expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute(
      'href',
      '#page-1'
    );
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('pages through unknown totals without inventing a count', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Pagination page={1} hasNextPage onPageChange={onPageChange} />
    );
    expect(screen.getByText('Page 1')).toBeVisible();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(
      screen.queryByRole('button', { name: /^Page \d+$/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Previous page' })
    ).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    rerender(<Pagination page={2} hasNextPage onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange.mock.calls).toEqual([[2], [1]]);
    await user.tab();
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(next).toHaveFocus();
    rerender(
      <Pagination
        page={3}
        hasNextPage={false}
        onPageChange={onPageChange}
        labels={{ page: (page) => `Seite ${page}` }}
      />
    );
    expect(screen.getByText('Seite 3')).toBeVisible();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).not.toBeDisabled();
    expect(next).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Previous page' })
    ).not.toHaveAttribute('aria-disabled', 'true');
    rerender(
      <Pagination page={3} hasNextPage onPageChange={onPageChange} disabled />
    );
    for (const button of screen.getAllByRole('button'))
      expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(onPageChange).toHaveBeenCalledTimes(2);
  });

  it('handles empty and shrinking results with a localized compact summary', async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination page={1} pageCount={0} onPageChange={onPageChange} />
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    rerender(
      <Pagination
        page={10}
        pageCount={3}
        variant="compact"
        onPageChange={onPageChange}
        labels={{
          previous: 'Zurück',
          next: 'Weiter',
          summary: (page, count) => `Seite ${page} von ${count}`,
        }}
      />
    );
    expect(screen.getByText('Seite 3 von 3')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Weiter' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(onPageChange).not.toHaveBeenCalled();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Zurück' }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
  });
});
