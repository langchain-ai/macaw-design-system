import { MemoryRouter, Link as RouterLink } from 'react-router-dom';
import { expect, waitFor, within } from 'storybook/test';

import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';
import { FolderIcon } from '@phosphor-icons/react/dist/ssr/Folder';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Badge } from '../Badge';
import { Button } from '../Button';
import { Skeleton } from '../Skeleton';
import { Text } from '../Text';
import { Breadcrumb, BreadcrumbLink, BreadcrumbPage } from './Breadcrumb';

const meta: Meta<typeof Breadcrumb> = {
  title: 'Components/Navigation/Breadcrumb',
  component: Breadcrumb,
  subcomponents: { BreadcrumbLink, BreadcrumbPage },
  tags: [
    'autodocs',
    'a11y-test',
    'breadcrumb',
    'navigation',
    'hierarchy',
    'path',
    'router link',
    'truncation',
    'single line',
    'collapse',
    'overflow menu',
    'ellipsis',
  ],
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    docs: {
      description: {
        component:
          'Compact navigation trail with native or router links and a noninteractive current page. Labels cap at 200px, or 148px when condensed, and reveal a tooltip only when clipped. Trails stay on one line and scroll horizontally when needed. Consumers own routing, layout decisions, data, and loading or error messages.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof Breadcrumb>;

export const Default: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Projects' })).toHaveFocus();
  },
  render: (args) => (
    <Breadcrumb {...args}>
      <BreadcrumbLink href="#projects" leftDecorator={FolderIcon}>
        Projects
      </BreadcrumbLink>
      <BreadcrumbLink href="#project">Support Agent</BreadcrumbLink>
      <BreadcrumbPage>Trace Details</BreadcrumbPage>
    </Breadcrumb>
  ),
};

/** A custom separator, router links, a lone current page, a loading page, and an unavailable ancestor. */
export const Composition: Story = {
  render: () => (
    <div className="flex flex-col gap-space-4">
      <Breadcrumb
        aria-label="Chevron separator"
        separator={<CaretRightIcon size={10} weight="regular" />}
      >
        <BreadcrumbLink href="#files" leftDecorator={FolderIcon}>
          Files
        </BreadcrumbLink>
        <BreadcrumbLink href="#skills">Skills</BreadcrumbLink>
        <BreadcrumbPage>Research</BreadcrumbPage>
      </Breadcrumb>
      <MemoryRouter>
        <Breadcrumb aria-label="Router links">
          <BreadcrumbLink as={<RouterLink to="/projects" />}>
            Projects
          </BreadcrumbLink>
          <BreadcrumbPage>Support Agent</BreadcrumbPage>
        </Breadcrumb>
      </MemoryRouter>
      <Breadcrumb aria-label="Current page only">
        <BreadcrumbPage>Projects</BreadcrumbPage>
      </Breadcrumb>
      <Breadcrumb aria-label="Loading" aria-busy="true">
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        <span role="status" aria-label="Loading breadcrumb">
          <Skeleton className="h-3 w-24" />
        </span>
      </Breadcrumb>
      <Breadcrumb aria-label="Unavailable ancestor">
        <BreadcrumbLink href="#files" leftDecorator={FolderIcon}>
          Files
        </BreadcrumbLink>
        <Text as="span" variant="sm" weight="semibold" color="quaternary">
          Unavailable Folder
        </Text>
        <BreadcrumbPage>Notes</BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};

/** Labels cap at 200px, or 148px when condensed, and show a tooltip once clipped. A clipped current page becomes focusable. */
export const Truncation: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);
    const longCurrent = 'A Very Long Current Page Name That Needs a Tooltip';
    const [standard, condensed] = canvas.getAllByText(longCurrent);
    await expect(standard.getBoundingClientRect().width).toBeCloseTo(200, 0);
    await expect(condensed.getBoundingClientRect().width).toBeCloseTo(148, 0);

    const link = canvas.getByRole('link', {
      name: 'Support Agent With a Very Long Project Name',
    });
    await userEvent.hover(link);
    await expect(await body.findByRole('tooltip')).toHaveTextContent(
      'Support Agent With a Very Long Project Name'
    );
    await userEvent.unhover(link);
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(body.queryByRole('tooltip')).not.toBeInTheDocument()
    );

    link.focus();
    await userEvent.keyboard('{Escape}');
    await userEvent.tab();
    const current = standard.closest<HTMLElement>('[aria-current="page"]')!;
    await expect(current).toHaveFocus();
    await expect(await body.findByRole('tooltip')).toHaveTextContent(
      longCurrent
    );
    await userEvent.keyboard('{Escape}');
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
      <Breadcrumb aria-label="Standard breadcrumb">
        <BreadcrumbLink href="#project">
          Support Agent With a Very Long Project Name
        </BreadcrumbLink>
        <BreadcrumbPage>
          A Very Long Current Page Name That Needs a Tooltip
        </BreadcrumbPage>
      </Breadcrumb>
      <Breadcrumb aria-label="Condensed breadcrumb" condensed>
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        <BreadcrumbPage>
          A Very Long Current Page Name That Needs a Tooltip
        </BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};

/** A trail that doesn't fit stays on one line and scrolls. Focus scrolls each link into view, and the arrow keys scroll the focused list. */
export const Scrolling: Story = {
  play: async ({ canvas, userEvent }) => {
    const navigation = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    const bounds = navigation.getBoundingClientRect();
    const list = canvas.getByRole('list');
    const items = canvas.getAllByRole('listitem');
    for (const item of items) {
      await expect(item.getBoundingClientRect().top).toBeCloseTo(
        items[0].getBoundingClientRect().top,
        0
      );
    }
    await expect(navigation.scrollWidth).toBeLessThanOrEqual(
      navigation.clientWidth
    );

    await waitFor(() => expect(list).toHaveAttribute('tabindex', '0'));
    await userEvent.tab();
    await expect(list).toHaveFocus();
    for (const link of canvas.getAllByRole('link')) {
      await userEvent.tab();
      await expect(link).toHaveFocus();
      await expect(link.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        bounds.left - 1
      );
      await expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
        bounds.right + 1
      );
    }
    // A current page that fits stays out of the tab order.
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Continue' })
    ).toHaveFocus();
  },
  render: () => (
    <div className="flex flex-col items-start gap-space-4">
      <div className="w-64 max-w-full">
        <Breadcrumb>
          <BreadcrumbLink href="#organization" leftDecorator={FolderIcon}>
            Organization
          </BreadcrumbLink>
          <BreadcrumbLink href="#workspace">Workspace</BreadcrumbLink>
          <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
          <BreadcrumbLink href="#project">Support Agent</BreadcrumbLink>
          <BreadcrumbLink href="#sessions">Sessions</BreadcrumbLink>
          <BreadcrumbPage>Trace</BreadcrumbPage>
        </Breadcrumb>
      </div>
      <Button color="secondary" size="sm">
        Continue
      </Button>
    </div>
  ),
};

const collapseTrail = (label: string, dataset = 'openfee-planted-bugs') => (
  <Breadcrumb collapse aria-label={label}>
    <BreadcrumbLink href="#datasets">Datasets & Experiments</BreadcrumbLink>
    <BreadcrumbLink href="#dataset">{dataset}</BreadcrumbLink>
    <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
  </Breadcrumb>
);

const collapsePlay = (canvas: HTMLElement) => {
  const trail = (label: string) =>
    within(canvas).getByRole('navigation', { name: label, hidden: true });
  return {
    trail,
    visibleLinks: (label: string) =>
      within(trail(label))
        .queryAllByRole('link')
        .map((link) => link.textContent),
    menuButton: (label: string) =>
      within(trail(label)).queryByRole('button', { name: 'Hidden pages' }),
  };
};

/** Fits one line by folding earlier pages into "…", then truncating the current page from its start, then hiding. */
export const Collapse: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const { trail, visibleLinks, menuButton } = collapsePlay(canvasElement);

    // Pages longer than the 200px cap show whole while they fit.
    await waitFor(() =>
      expect(visibleLinks('Wide trail')).toEqual([
        'Datasets & Experiments',
        'openfee-planted-bugs-with-a-much-longer-dataset-name',
      ])
    );
    await expect(menuButton('Wide trail')).toBeNull();
    const longLabel = within(trail('Wide trail')).getByText(
      'openfee-planted-bugs-with-a-much-longer-dataset-name'
    );
    await expect(longLabel.scrollWidth).toBeLessThanOrEqual(
      longLabel.clientWidth
    );

    await waitFor(() => expect(visibleLinks('Truncating trail')).toEqual([]));
    const label = within(trail('Truncating trail'))
      .getByText('repro-experiments-tag-67253c')
      .closest('[dir="ltr"]')!.parentElement!;
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    await expect(getComputedStyle(label).direction).toBe('rtl');
    await waitFor(() => expect(menuButton('Truncating trail')).toBeVisible());
    await userEvent.hover(menuButton('Truncating trail')!);
    await expect(
      await within(document.body).findByRole('tooltip')
    ).toHaveTextContent('Datasets & Experiments / openfee-planted-bugs');
    await userEvent.unhover(menuButton('Truncating trail')!);
    await userEvent.keyboard('{Escape}');

    await waitFor(() =>
      expect(visibleLinks('Folding trail')).toEqual(['openfee-planted-bugs'])
    );
    await waitFor(() => expect(menuButton('Folding trail')).toBeVisible());
    await userEvent.click(menuButton('Folding trail')!);
    const menu = await within(document.body).findByRole('menu');
    await expect(
      within(menu).getByRole('menuitem', { name: 'Datasets & Experiments' })
    ).toHaveAttribute('href', '#datasets');
    await userEvent.keyboard('{Escape}');

    await waitFor(() =>
      expect(
        getComputedStyle(
          within(trail('Hidden trail')).getByRole('list', { hidden: true })
        ).visibility
      ).toBe('hidden')
    );

    for (const name of [
      'Wide trail',
      'Folding trail',
      'Truncating trail',
      'Hidden trail',
    ]) {
      const navigation = trail(name);
      await expect(navigation.scrollWidth).toBeLessThanOrEqual(
        navigation.clientWidth
      );
    }
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
      <div className="w-[56rem] max-w-full">
        {collapseTrail(
          'Wide trail',
          'openfee-planted-bugs-with-a-much-longer-dataset-name'
        )}
      </div>
      <div className="w-[27rem] max-w-full">
        {collapseTrail('Folding trail')}
      </div>
      <div className="w-48">{collapseTrail('Truncating trail')}</div>
      <div className="w-12">{collapseTrail('Hidden trail')}</div>
    </div>
  ),
};

/** Renders two pages, the way app route crumbs often do. */
const DatasetPages = () => (
  <>
    <BreadcrumbLink href="#dataset">openfee-planted-bugs</BreadcrumbLink>
    <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
  </>
);

/** Renders a badge beside its link. */
const ToolsPage = () => (
  <>
    <BreadcrumbLink href="#tools">Tools</BreadcrumbLink>
    <Badge size="sm" color="primary" className="ml-space-2">
      Beta
    </Badge>
  </>
);

/** Renders nothing, like an app crumb that hides on some pages. */
const NoCrumb = () => null;

/** Pages rendered by your own components. Each link or page is a page, a badge folds with its link, and a component that renders nothing isn't a page. The last page shown reads as current. */
export const CollapseWithComponents: Story = {
  play: async ({ canvasElement }) => {
    const { trail, visibleLinks, menuButton } = collapsePlay(canvasElement);
    const separators = (label: string) =>
      trail(label).querySelectorAll(
        '[data-breadcrumb-page] > [aria-hidden="true"]'
      ).length;

    await waitFor(() =>
      expect(visibleLinks('Several pages')).toEqual(['openfee-planted-bugs'])
    );
    await waitFor(() => expect(menuButton('Several pages')).toBeVisible());

    await waitFor(() => expect(visibleLinks('Badge')).not.toContain('Tools'));
    await expect(within(trail('Badge')).getByText('Beta')).not.toBeVisible();

    await waitFor(() => expect(separators('Leading empty child')).toBe(0));
    await waitFor(() => expect(separators('Trailing empty child')).toBe(1));
    const lastLink = within(trail('Trailing empty child')).getByText('Tracing');
    const current = within(trail('Current page')).getByText('Tracing');
    await waitFor(() =>
      expect(getComputedStyle(lastLink).color).toBe(
        getComputedStyle(current).color
      )
    );
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
      <div className="w-[27rem] max-w-full">
        <Breadcrumb collapse aria-label="Several pages">
          <BreadcrumbLink href="#datasets">
            Datasets & Experiments
          </BreadcrumbLink>
          <DatasetPages />
        </Breadcrumb>
      </div>
      <div className="w-72 max-w-full">
        <Breadcrumb collapse aria-label="Badge">
          <BreadcrumbLink href="#datasets">
            Datasets & Experiments
          </BreadcrumbLink>
          <ToolsPage />
          <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
        </Breadcrumb>
      </div>
      <Breadcrumb collapse aria-label="Leading empty child">
        <NoCrumb />
        <BreadcrumbLink href="#insights" aria-current="page">
          Insights
        </BreadcrumbLink>
      </Breadcrumb>
      <Breadcrumb collapse aria-label="Trailing empty child">
        <BreadcrumbLink href="#agents">Agents</BreadcrumbLink>
        <BreadcrumbLink href="#tracing">Tracing</BreadcrumbLink>
        <NoCrumb />
      </Breadcrumb>
      <Breadcrumb collapse aria-label="Current page">
        <BreadcrumbLink href="#agents">Agents</BreadcrumbLink>
        <BreadcrumbPage>Tracing</BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};
