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

export const ChevronSeparator: Story = {
  render: () => (
    <Breadcrumb separator={<CaretRightIcon size={10} weight="regular" />}>
      <BreadcrumbLink href="#files" leftDecorator={FolderIcon}>
        Files
      </BreadcrumbLink>
      <BreadcrumbLink href="#skills">Skills</BreadcrumbLink>
      <BreadcrumbPage>Research</BreadcrumbPage>
    </Breadcrumb>
  ),
};

export const RouterLinks: Story = {
  render: () => (
    <MemoryRouter>
      <Breadcrumb>
        <BreadcrumbLink as={<RouterLink to="/projects" />}>
          Projects
        </BreadcrumbLink>
        <BreadcrumbPage>Support Agent</BreadcrumbPage>
      </Breadcrumb>
    </MemoryRouter>
  ),
};

export const Narrow: Story = {
  play: async ({ canvas }) => {
    const navigation = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(navigation.scrollWidth).toBeLessThanOrEqual(
      navigation.clientWidth
    );
    const label = canvas.getByText(
      'Support Agent With a Very Long Project Name'
    );
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    const items = canvas.getAllByRole('listitem');
    const firstTop = items[0].getBoundingClientRect().top;
    for (const item of items) {
      await expect(item.getBoundingClientRect().top).toBeCloseTo(firstTop, 0);
    }
  },
  render: () => (
    <div className="w-64 max-w-full">
      <Breadcrumb>
        <BreadcrumbLink href="#projects" leftDecorator={FolderIcon}>
          Projects
        </BreadcrumbLink>
        <BreadcrumbLink href="#project">
          Support Agent With a Very Long Project Name
        </BreadcrumbLink>
        <BreadcrumbPage>A Very Long Trace Name That Truncates</BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};

export const Condensed: Story = {
  play: async ({ canvas }) => {
    const standard = within(
      canvas.getByRole('navigation', { name: 'Standard breadcrumb' })
    ).getByText('A Very Long Current Page Label That Needs Truncation');
    const condensed = within(
      canvas.getByRole('navigation', { name: 'Condensed breadcrumb' })
    ).getByText('A Very Long Current Page Label That Needs Truncation');
    await expect(standard.getBoundingClientRect().width).toBeCloseTo(200, 0);
    await expect(condensed.getBoundingClientRect().width).toBeCloseTo(148, 0);
    await expect(standard.scrollWidth).toBeGreaterThan(standard.clientWidth);
    await expect(condensed.scrollWidth).toBeGreaterThan(condensed.clientWidth);
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
      <Breadcrumb aria-label="Standard breadcrumb">
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        <BreadcrumbPage>
          A Very Long Current Page Label That Needs Truncation
        </BreadcrumbPage>
      </Breadcrumb>
      <Breadcrumb aria-label="Condensed breadcrumb" condensed>
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        <BreadcrumbPage>
          A Very Long Current Page Label That Needs Truncation
        </BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};

export const DeepTrail: Story = {
  play: async ({ canvas, userEvent }) => {
    const navigation = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    const links = canvas.getAllByRole('link');
    const bounds = navigation.getBoundingClientRect();
    links[0].focus();
    for (const [index, link] of links.entries()) {
      if (index > 0) await userEvent.tab();
      await expect(link).toHaveFocus();
      await expect(link.getBoundingClientRect().width).toBeGreaterThan(0);
      await expect(link.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        bounds.left - 1
      );
      await expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(
        bounds.right + 1
      );
    }
    const current = canvas
      .getByText('A Long Current Trace Label That Still Remains Reachable')
      .closest<HTMLElement>('[aria-current="page"]')!;
    await userEvent.tab();
    await expect(current).toHaveFocus();
    await waitFor(() => {
      expect(current.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        bounds.left - 1
      );
      expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(
        bounds.right + 1
      );
    });
    await expect(
      navigation.querySelectorAll('a a, a button, button a, button button')
    ).toHaveLength(0);
    await userEvent.keyboard('{Escape}');
  },
  render: () => (
    <div className="w-64 max-w-full">
      <Breadcrumb condensed>
        <BreadcrumbLink href="#organization" leftDecorator={FolderIcon}>
          Organization
        </BreadcrumbLink>
        <BreadcrumbLink href="#workspace">Workspace</BreadcrumbLink>
        <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
        <BreadcrumbLink href="#project">Support Agent</BreadcrumbLink>
        <BreadcrumbLink href="#sessions">Sessions</BreadcrumbLink>
        <BreadcrumbLink href="#session">Latest Session</BreadcrumbLink>
        <BreadcrumbPage>
          A Long Current Trace Label That Still Remains Reachable
        </BreadcrumbPage>
      </Breadcrumb>
    </div>
  ),
};

export const ClippedLabelTooltips: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body);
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

    canvas.getByRole('link', { name: 'Projects' }).focus();
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(await body.findByRole('tooltip')).toHaveTextContent(
      'Support Agent With a Very Long Project Name'
    );
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(body.queryByRole('tooltip')).not.toBeInTheDocument()
    );

    const current = canvas
      .getByText('A Very Long Current Page Name That Needs a Tooltip')
      .closest<HTMLElement>('[aria-current="page"]')!;
    await userEvent.tab();
    await expect(current).toHaveFocus();
    await expect(await body.findByRole('tooltip')).toHaveTextContent(
      'A Very Long Current Page Name That Needs a Tooltip'
    );
    await expect(current.tagName).toBe('SPAN');
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
  },
  render: () => (
    <Breadcrumb>
      <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
      <BreadcrumbLink href="#project">
        Support Agent With a Very Long Project Name
      </BreadcrumbLink>
      <BreadcrumbPage>
        A Very Long Current Page Name That Needs a Tooltip
      </BreadcrumbPage>
    </Breadcrumb>
  ),
};

export const ShortCurrentPage: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Tab to an overflowing single-line trail and use the left and right arrow keys to scroll. A short current-page label remains outside the tab order even when it starts beyond the visible edge.',
      },
    },
  },
  play: async ({ canvas, userEvent }) => {
    const list = canvas.getByRole('list');
    const label = canvas.getByText('Trace');
    const current = label.closest<HTMLElement>('[aria-current="page"]')!;
    await expect(label.scrollWidth).toBe(label.clientWidth);
    await expect(current).toHaveAttribute('tabindex', '-1');
    await waitFor(() => expect(list).toHaveAttribute('tabindex', '0'));
    list.focus();
    await expect(list).toHaveFocus();

    // Testing Library keyboard events cannot invoke native browser scrolling.
    // Exercise the actual scroll container here; arrow-key behavior is manual QA.
    list.scrollTo({ left: list.scrollWidth, behavior: 'smooth' });
    await waitFor(() => {
      const bounds = list.getBoundingClientRect();
      expect(current.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        bounds.left - 1
      );
      expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(
        bounds.right + 1
      );
    });

    list.scrollLeft = 0;
    for (const link of canvas.getAllByRole('link')) {
      await userEvent.tab();
      await expect(link).toHaveFocus();
    }
    await userEvent.tab();
    await expect(
      canvas.getByRole('button', { name: 'Continue' })
    ).toHaveFocus();
  },
  render: () => (
    <div className="flex flex-col items-start gap-space-4">
      <div className="w-64 max-w-full">
        <Breadcrumb>
          <BreadcrumbLink href="#organization">Organization</BreadcrumbLink>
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

export const CurrentPageOnly: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbPage>Projects</BreadcrumbPage>
    </Breadcrumb>
  ),
};

export const Loading: Story = {
  render: () => (
    <Breadcrumb aria-busy="true">
      <BreadcrumbLink href="#projects">Projects</BreadcrumbLink>
      <span role="status" aria-label="Loading breadcrumb">
        <Skeleton className="h-3 w-24" />
      </span>
    </Breadcrumb>
  ),
};

export const UnavailableAncestor: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbLink href="#files" leftDecorator={FolderIcon}>
        Files
      </BreadcrumbLink>
      <Text as="span" variant="xs" weight="medium" color="quaternary">
        Unavailable Folder
      </Text>
      <BreadcrumbPage>Notes</BreadcrumbPage>
    </Breadcrumb>
  ),
};

export const KeyboardFocus: Story = {
  ...Default,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Projects' })).toHaveFocus();
  },
};

const collapseTrail = (label: string, dataset = 'openfee-planted-bugs') => (
  <Breadcrumb collapse aria-label={label}>
    <BreadcrumbLink href="#datasets">Datasets & Experiments</BreadcrumbLink>
    <BreadcrumbLink href="#dataset">{dataset}</BreadcrumbLink>
    <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
  </Breadcrumb>
);

/** Renders two pages from one component, the way app route crumbs often do. */
const DatasetPages = () => (
  <>
    <BreadcrumbLink href="#dataset">openfee-planted-bugs</BreadcrumbLink>
    <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
  </>
);

/** Stands in for an app crumb that renders nothing on some pages. */
const NoCrumb = () => null;

/** Children that render nothing get no page, and the last page shown reads as current. */
export const EmptyChildren: Story = {
  play: async ({ canvas }) => {
    const trail = (label: string) =>
      canvas.getByRole('navigation', { name: label });
    const separators = (label: string) =>
      trail(label).querySelectorAll(
        '[data-breadcrumb-page] > [aria-hidden="true"]'
      ).length;

    await waitFor(() => expect(separators('Leading empty child')).toBe(0));
    await waitFor(() => expect(separators('Trailing empty child')).toBe(1));
    const current = within(trail('Current page')).getByText('Tracing');
    const lastLink = within(trail('Trailing empty child')).getByText('Tracing');
    await waitFor(() =>
      expect(getComputedStyle(lastLink).color).toBe(
        getComputedStyle(current).color
      )
    );
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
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

/** Renders a badge beside its link, which folds along with the link. */
const ToolsPage = () => (
  <>
    <BreadcrumbLink href="#tools">Tools</BreadcrumbLink>
    <Badge size="sm" color="primary" className="ml-space-2">
      Beta
    </Badge>
  </>
);

/** Fits one line by folding earlier pages into "…", then truncating the current page from its start, then hiding. */
export const Collapse: Story = {
  play: async ({ canvas, userEvent }) => {
    const trail = (label: string) =>
      canvas.getByRole('navigation', { name: label, hidden: true });
    const visibleLinks = (label: string) =>
      within(trail(label))
        .queryAllByRole('link')
        .map((link) => link.textContent);
    const menuButton = (label: string) =>
      within(trail(label)).queryByRole('button', { name: 'Hidden pages' });

    await waitFor(() =>
      expect(visibleLinks('Wide trail')).toEqual([
        'Datasets & Experiments',
        'openfee-planted-bugs',
      ])
    );
    await expect(menuButton('Wide trail')).toBeNull();

    // A page name longer than the old 200px cap shows whole instead of clipping.
    await waitFor(() =>
      expect(visibleLinks('Long page trail')).toEqual([
        'openfee-planted-bugs-with-a-much-longer-dataset-name',
      ])
    );
    const longLabel = within(trail('Long page trail')).getByText(
      'openfee-planted-bugs-with-a-much-longer-dataset-name'
    );
    await expect(longLabel.scrollWidth).toBeLessThanOrEqual(
      longLabel.clientWidth
    );

    await waitFor(() =>
      expect(visibleLinks('Folding trail')).toEqual(['openfee-planted-bugs'])
    );
    await waitFor(() => expect(menuButton('Folding trail')).toBeVisible());

    await waitFor(() =>
      expect(visibleLinks('Wrapped trail')).toEqual(['openfee-planted-bugs'])
    );
    await waitFor(() => expect(menuButton('Wrapped trail')).toBeVisible());

    await waitFor(() =>
      expect(visibleLinks('Badge trail')).toEqual([
        'Datasets & Experiments',
        'Tools',
      ])
    );
    await expect(within(trail('Badge trail')).getByText('Beta')).toBeVisible();
    await waitFor(() =>
      expect(visibleLinks('Folded badge trail')).not.toContain('Tools')
    );
    await expect(
      within(trail('Folded badge trail')).getByText('Beta')
    ).not.toBeVisible();

    await waitFor(() => expect(visibleLinks('Truncating trail')).toEqual([]));
    const current = within(trail('Truncating trail')).getByText(
      'repro-experiments-tag-67253c'
    );
    const label = current.closest('[dir="ltr"]')?.parentElement;
    await expect(label?.scrollWidth).toBeGreaterThan(label?.clientWidth ?? 0);
    await expect(getComputedStyle(label ?? current).direction).toBe('rtl');

    await waitFor(() =>
      expect(
        getComputedStyle(
          within(trail('Hidden trail')).getByRole('list', {
            hidden: true,
          })
        ).visibility
      ).toBe('hidden')
    );

    for (const name of [
      'Wide trail',
      'Long page trail',
      'Folding trail',
      'Wrapped trail',
      'Badge trail',
      'Folded badge trail',
      'Truncating trail',
      'Hidden trail',
    ]) {
      const navigation = trail(name);
      await expect(navigation.scrollWidth).toBeLessThanOrEqual(
        navigation.clientWidth
      );
    }

    await userEvent.hover(menuButton('Truncating trail')!);
    await expect(
      await within(document.body).findByRole('tooltip')
    ).toHaveTextContent('Datasets & Experiments / openfee-planted-bugs');
    await userEvent.unhover(menuButton('Truncating trail')!);
    await userEvent.keyboard('{Escape}');

    await userEvent.click(menuButton('Folding trail')!);
    const menu = await within(document.body).findByRole('menu');
    await expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent)
    ).toEqual(['Datasets & Experiments']);
    await expect(
      within(menu).getByRole('menuitem', { name: 'Datasets & Experiments' })
    ).toHaveAttribute('href', '#datasets');
    await userEvent.keyboard('{Escape}');
  },
  render: () => (
    <div className="flex flex-col gap-space-4">
      <div className="w-[36rem] max-w-full">{collapseTrail('Wide trail')}</div>
      <div className="w-[44rem] max-w-full">
        {collapseTrail(
          'Long page trail',
          'openfee-planted-bugs-with-a-much-longer-dataset-name'
        )}
      </div>
      <div className="w-[27rem] max-w-full">
        {collapseTrail('Folding trail')}
      </div>
      <div className="w-[27rem] max-w-full">
        <Breadcrumb collapse aria-label="Wrapped trail">
          <BreadcrumbLink href="#datasets">
            Datasets & Experiments
          </BreadcrumbLink>
          <DatasetPages />
        </Breadcrumb>
      </div>
      <div className="w-[36rem] max-w-full">
        <Breadcrumb collapse aria-label="Badge trail">
          <BreadcrumbLink href="#datasets">
            Datasets & Experiments
          </BreadcrumbLink>
          <ToolsPage />
          <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
        </Breadcrumb>
      </div>
      <div className="w-72 max-w-full">
        <Breadcrumb collapse aria-label="Folded badge trail">
          <BreadcrumbLink href="#datasets">
            Datasets & Experiments
          </BreadcrumbLink>
          <ToolsPage />
          <BreadcrumbPage>repro-experiments-tag-67253c</BreadcrumbPage>
        </Breadcrumb>
      </div>
      <div className="w-48">{collapseTrail('Truncating trail')}</div>
      <div className="w-12">{collapseTrail('Hidden trail')}</div>
    </div>
  ),
};
