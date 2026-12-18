import { useState } from 'react';

import { expect, within } from 'storybook/test';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Select } from '../Select';
import { Text } from '../Text';
import { Pagination, type PaginationProps } from './Pagination';

const meta: Meta<typeof Pagination> = {
  title: 'Components/Navigation/Pagination',
  component: Pagination,
  tags: ['autodocs', 'a11y-test', 'pagination', 'navigation', 'table footer'],
  parameters: { layout: 'padded', a11y: { test: 'error' } },
  args: { page: 1, pageCount: 24 },
  argTypes: {
    size: { control: 'select', options: ['sm', 'md'] },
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
  name: 'Overview',
  args: { pageCount: 3 },
  render: ({ page, pageCount, size, disabled }) => (
    <Demo
      page={page}
      pageCount={pageCount}
      size={size}
      disabled={disabled}
      key={`${page}-${pageCount}`}
    />
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const previous = canvas.getByRole('button', { name: 'Previous page' });
    const next = canvas.getByRole('button', { name: 'Next page' });
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await userEvent.tab();
    await expect(next).toHaveFocus();
    const tooltip = await within(canvasElement.ownerDocument.body).findByRole(
      'tooltip'
    );
    await expect(tooltip).toHaveTextContent('Next page');
    await expect(next).toHaveAccessibleDescription('Next page');
    await userEvent.keyboard('{Enter}');
    await expect(next).toHaveFocus();
    await expect(canvas.getByText('Page 2 of 3')).toBeVisible();
    for (const [boundary, presses] of [
      [next, 1],
      [previous, 2],
    ] as const) {
      boundary.focus();
      for (let press = 0; press < presses; press++) {
        await userEvent.keyboard('{Enter}');
      }
      await expect(boundary).toHaveFocus();
      await expect(boundary).toHaveAttribute('aria-disabled', 'true');
      await expect(boundary).not.toBeDisabled();
      await expect(boundary).toHaveAttribute('tabindex', '-1');
    }
  },
};

export const UnknownTotal: Story = {
  render: () => {
    const [page, setPage] = useState(1);
    return (
      <Pagination
        page={page}
        hasNextPage={page < 3}
        onPageChange={setPage}
        controlDataAttributes={{ 'data-pagination-control': true }}
      />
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
        <Demo page={9} aria-label="Narrow pagination" />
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
  play: async ({ canvas, userEvent }) => {
    const navigation = canvas.getByRole('navigation', {
      name: 'Narrow pagination',
    });
    const buttons = within(navigation).getAllByRole('button');
    const bounds = buttons.map((button) =>
      button.getBoundingClientRect().toJSON()
    );
    await userEvent.click(
      within(navigation).getByRole('button', { name: 'Next page' })
    );
    await expect(canvas.getByText('Page 10 of 24')).toBeVisible();
    for (const [index, button] of buttons.entries()) {
      await expect(button.getBoundingClientRect().toJSON()).toEqual(
        bounds[index]
      );
    }
    for (const navigation of canvas.getAllByRole('navigation')) {
      await expect(navigation.scrollWidth).toBeLessThanOrEqual(
        navigation.clientWidth
      );
    }
    await expect(canvas.getByText('Page 5000000 of 10000000')).toBeVisible();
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
    <div className="flex items-center justify-end gap-space-2 border-t border-subtle py-space-3">
      <Pagination
        page={page}
        pageCount={Math.ceil(47 / size)}
        onPageChange={setPage}
        aria-label="Results"
      />
      <Select
        aria-label="Rows per page"
        value={pageSize}
        onChange={(value) => {
          if (!value) return;
          setPageSize(value);
          setPage(1);
        }}
        options={['10', '20', '50'].map((value) => ({
          value,
          label: `${value} / page`,
        }))}
        size="sm"
        triggerClassName="w-24 shrink-0"
      />
    </div>
  );
}

export const TableFooter: Story = { render: () => <Footer /> };
