import { useState } from 'react';

import { expect, within } from 'storybook/test';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Select } from '../Select';
import { Text } from '../Text';
import { Pagination, type PaginationProps } from './Pagination';

const meta: Meta<typeof Pagination> = {
  title: 'Components/Navigation/Pagination',
  component: Pagination,
  tags: [
    'autodocs',
    'a11y-test',
    'pagination',
    'navigation',
    'table footer',
    'responsive',
  ],
  parameters: { layout: 'padded', a11y: { test: 'error' } },
  args: { page: 1, pageCount: 24 },
  argTypes: {
    size: { control: 'select', options: ['sm', 'md'] },
    variant: { control: 'select', options: ['numbered', 'compact'] },
    onPageChange: { control: false },
    getPageHref: { control: false },
    labels: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="w-full max-w-3xl">
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof Pagination>;
type KnownTotalProps = Extract<PaginationProps, { pageCount: number }>;

function Demo({
  page: initial = 1,
  pageCount = 24,
  ...props
}: Partial<Omit<KnownTotalProps, 'onPageChange' | 'getPageHref'>>) {
  const [page, setPage] = useState(initial);
  return (
    <Pagination
      {...props}
      page={page}
      pageCount={pageCount}
      onPageChange={setPage}
    />
  );
}

export const Default: Story = {
  render: ({ page, pageCount, size, variant, disabled }) => (
    <Demo
      page={page}
      pageCount={pageCount}
      size={size}
      variant={variant}
      disabled={disabled}
      key={`${page}-${pageCount}`}
    />
  ),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const previous = canvas.getByRole('button', { name: 'Previous page' });
    const next = canvas.getByRole('button', { name: 'Next page' });
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    next.focus();
    await userEvent.keyboard('{Enter}');
    await expect(next).toHaveFocus();
    await expect(
      canvas.getByRole('button', { name: 'Page 2' })
    ).toHaveAttribute('aria-current', 'page');
    await userEvent.hover(next);
    const tooltip = await within(canvasElement.ownerDocument.body).findByRole(
      'tooltip'
    );
    await expect(tooltip).toHaveTextContent('Next page');
    await userEvent.unhover(next);
    for (const [page, away, boundary] of [
      [args.pageCount!, previous, next],
      [1, next, previous],
    ] as const) {
      await userEvent.click(
        canvas.getByRole('button', { name: `Page ${page}` })
      );
      away.focus();
      await userEvent.keyboard('{Enter}');
      boundary.focus();
      await userEvent.keyboard('{Enter}');
      await expect(boundary).toHaveFocus();
      await expect(boundary).toHaveAttribute('aria-disabled', 'true');
      await expect(boundary).not.toBeDisabled();
      await expect(boundary).toHaveAttribute('tabindex', '-1');
    }
  },
};

export const Compact: Story = {
  render: () => <Demo page={3} variant="compact" />,
};

export const UnknownTotal: Story = {
  render: () => {
    const [page, setPage] = useState(1);
    return (
      <Pagination page={page} hasNextPage={page < 3} onPageChange={setPage} />
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-space-4">
      <Demo page={4} size="sm" aria-label="Small pagination" />
      <Demo page={4} size="md" aria-label="Medium pagination" />
    </div>
  ),
};

export const Narrow: Story = {
  render: () => (
    <div className="flex flex-col gap-space-4">
      <div className="w-64 max-w-full">
        <Demo page={12} aria-label="Narrow pagination" />
      </div>
      <div className="w-md max-w-full">
        <Demo
          page={5_000_000}
          pageCount={10_000_000}
          aria-label="Large page numbers"
        />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    for (const navigation of canvas.getAllByRole('navigation')) {
      await expect(navigation.scrollWidth).toBeLessThanOrEqual(
        navigation.clientWidth
      );
    }
    await expect(canvas.getByText('Page 12 of 24')).toBeVisible();
    await expect(canvas.getByText('Page 5000000 of 10000000')).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Page 12' })
    ).not.toBeInTheDocument();
  },
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-space-4">
      {[
        { label: 'First Page', page: 1, pageCount: 24 },
        { label: 'Middle Pages', page: 12, pageCount: 24 },
        { label: 'Last Page', page: 24, pageCount: 24 },
        { label: 'Disabled', page: 12, pageCount: 24, disabled: true },
        { label: 'Single Page', page: 1, pageCount: 1 },
        { label: 'Empty · No Pagination', page: 1, pageCount: 0 },
      ].map(({ label, ...props }) => (
        <div key={label} className="flex flex-col gap-space-1">
          <Text variant="sm" color="secondary">
            {label}
          </Text>
          <Demo {...props} aria-label={label} />
        </div>
      ))}
    </div>
  ),
};

export const Links: Story = {
  render: () => (
    <Pagination
      page={3}
      pageCount={12}
      getPageHref={(page) => `#results-page-${page}`}
    />
  ),
};

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" lang="ar">
      <Demo
        page={3}
        aria-label="التنقل بين الصفحات"
        labels={{
          previous: 'الصفحة السابقة',
          next: 'الصفحة التالية',
          page: (page) => `الصفحة ${page}`,
          summary: (page, count) => `الصفحة ${page} من ${count}`,
        }}
      />
    </div>
  ),
};

function Footer() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState('10');
  const size = Number(pageSize);
  return (
    <div className="flex flex-wrap items-center justify-between gap-space-3 border-t border-subtle py-space-3">
      <Text variant="sm" color="secondary" role="status">
        {(page - 1) * size + 1}–{Math.min(page * size, 47)} of 47 results
      </Text>
      <div className="flex items-center gap-space-2">
        <Select
          aria-label="Rows per page"
          value={pageSize}
          onChange={(value) => {
            if (!value) return;
            setPageSize(value);
            setPage(1);
          }}
          options={[{ value: '10' }, { value: '20' }, { value: '50' }]}
          size="sm"
          triggerClassName="w-16"
        />
        <Pagination
          page={page}
          pageCount={Math.ceil(47 / size)}
          onPageChange={setPage}
          size="sm"
          variant="compact"
          aria-label="Results"
        />
      </div>
    </div>
  );
}

export const TableFooter: Story = { render: () => <Footer /> };
