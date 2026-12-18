import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';

import { expect, waitFor, within } from 'storybook/test';

import { TooltipProvider } from '@radix-ui/react-tooltip';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  HeaderTitleActionSlot,
  SplitViewPane,
  type SplitViewPaneOverlayBounds,
} from '.';
import { Button } from '../Button';
import { Text } from '../Text';

const meta = {
  title: 'Components/Layout/SplitViewPane',
  component: SplitViewPane,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'Use SplitViewPane to inspect an item in detail while the underlying list, table, or page remains visible and interactive. It defaults to a portaled, resizable surface that overlays the page; the inline variant instead sits in the layout beside the page.',
          '',
          '**vs. Pane:** Use Pane for interruptive, detailed CRUD flows that require the user’s full attention.',
          '',
          '**vs. Dialog:** Use Dialog for short, centered modal tasks.',
          '',
          'Keep `title` to heading text. Place controls in `HeaderTitleActionSlot.Fill` so they remain outside the semantic heading.',
        ].join('\n'),
      },
    },
  },
  tags: ['autodocs', 'resizable', 'split', 'side panels', 'layout'],
  args: {
    open: false,
    children: null,
  },
  decorators: [
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
} satisfies Meta<typeof SplitViewPane>;

export default meta;

const runs = [
  { name: 'ChatOpenAI', status: 'Succeeded', latency: '1.42 s' },
  { name: 'Retrieve context', status: 'Succeeded', latency: '284 ms' },
  { name: 'Generate response', status: 'Succeeded', latency: '976 ms' },
];

type Run = (typeof runs)[number];

function RunList({
  action,
  onSelect,
}: {
  action: ReactNode;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-space-3">
      <div className="flex items-center justify-between">
        <div>
          <Text variant="h2">Runs</Text>
          <Text variant="sm" color="secondary">
            Select a run to inspect its details without leaving the list.
          </Text>
        </div>
        {action}
      </div>

      <div className="rounded-lg border border-subtle bg-surface-level-1">
        {runs.map((run, index) => (
          <Button
            key={run.name}
            variant="plain"
            color="secondary"
            aria-label={`Open ${run.name} details`}
            className="w-full justify-between rounded-none border-0 border-b border-subtle px-space-4 py-space-3 text-left first:rounded-t-lg last:rounded-b-lg last:border-b-0"
            onClick={() => onSelect(index)}
          >
            <Text variant="sm" weight="medium">
              {run.name}
            </Text>
            <Text variant="sm" color="secondary">
              {run.latency}
            </Text>
          </Button>
        ))}
      </div>
    </div>
  );
}

function RunSummary({ run }: { run: Run | undefined }) {
  return (
    <div className="flex flex-col gap-space-5 p-space-5">
      <div className="flex flex-col gap-space-1">
        <Text variant="h2">{run?.name}</Text>
        <Text variant="sm" color="secondary">
          {run?.status} · {run?.latency}
        </Text>
      </div>
    </div>
  );
}

export const RunDetails: StoryObj<typeof SplitViewPane> = {
  render: () => {
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const handleNext =
      selectedIndex < runs.length - 1
        ? () => setSelectedIndex((index) => index + 1)
        : undefined;
    const handlePrevious =
      selectedIndex > 0
        ? () => setSelectedIndex((index) => index - 1)
        : undefined;

    return (
      <div className="min-h-screen bg-surface-level-2 p-space-6">
        <RunList
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Open run details
            </Button>
          }
          onSelect={(index) => {
            setSelectedIndex(index);
            setOpen(true);
          }}
        />

        <SplitViewPane
          open={open}
          onClose={() => setOpen(false)}
          onExpand={() => setExpanded((value) => !value)}
          expanded={expanded}
          onNext={handleNext}
          onPrevious={handlePrevious}
          title="Run details"
          defaultWidthPx={720}
        >
          <HeaderTitleActionSlot.Fill>
            <Button size="sm" color="secondary" onClick={() => setOpen(false)}>
              Open full run
            </Button>
          </HeaderTitleActionSlot.Fill>
          <RunSummary run={runs[selectedIndex]} />
        </SplitViewPane>
      </div>
    );
  },
};

export const Expanded: StoryObj<typeof SplitViewPane> = {
  ...RunDetails,
  tags: ['a11y-test'],
  play: async ({ canvas, canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Open run details' })
    );
    const pane = await page.findByTestId('split-view-pane');
    await waitFor(() =>
      expect(pane.getAnimations({ subtree: true })).toHaveLength(0)
    );
    const initialLeft = pane.style.left;

    await userEvent.click(page.getByRole('button', { name: 'Expand' }));
    await waitFor(() => expect(pane.style.left).toBe('0px'));

    await userEvent.click(page.getByRole('button', { name: 'Collapse' }));
    await waitFor(() => expect(pane.style.left).toBe(initialLeft));
    await expect(
      page.getByRole('button', { name: 'Expand' })
    ).toBeInTheDocument();
  },
};

function useOverlayBounds() {
  const [bounds, setBounds] = useState<SplitViewPaneOverlayBounds>();
  const ref = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;

    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      setBounds({
        top: rect.top,
        right: document.documentElement.clientWidth - rect.right,
        left: rect.left,
      });
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return [bounds, ref] as const;
}

export const InPageFrame: StoryObj<typeof SplitViewPane> = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          'Pass `overlayBounds` to keep the pane inside a bordered page region, such as the body of an app shell, so the header and sidebar around it stay visible and usable. The pane continues the region’s top and side borders, runs over the gutter to the bottom of the viewport, and stops resizing or expanding at the region’s left edge.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [bounds, frameRef] = useOverlayBounds();

    return (
      <div className="flex h-screen flex-col bg-surface-level-2 pr-space-2 dark:bg-sidebar">
        <header className="flex h-12 shrink-0 items-center px-space-4">
          <Text variant="sm">Workspace header</Text>
        </header>
        <div className="flex min-h-0 flex-1 pb-space-2">
          <nav className="w-[13.5rem] shrink-0 px-space-4">
            <Text variant="sm" color="secondary">
              Sidebar
            </Text>
          </nav>
          <div
            ref={frameRef}
            data-testid="page-frame"
            className="min-w-0 flex-1 overflow-auto rounded-lg border border-muted bg-surface-level-1 p-space-6"
          >
            <RunList
              action={
                <Button size="sm" onClick={() => setOpen(true)}>
                  Open run details
                </Button>
              }
              onSelect={() => setOpen(true)}
            />
          </div>
        </div>

        <SplitViewPane
          open={open}
          onClose={() => setOpen(false)}
          onExpand={() => setExpanded((value) => !value)}
          expanded={expanded}
          title="Run details"
          defaultWidthPx={720}
          overlayBounds={bounds}
        >
          <RunSummary run={runs[0]} />
        </SplitViewPane>
      </div>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Open run details' })
    );
    const pane = await page.findByRole('region', { name: 'Run details' });
    const handle = page.getByRole('separator', { name: 'Resize pane' });
    const frame = canvas.getByTestId('page-frame').getBoundingClientRect();

    // The pane slides in, so wait for where it settles rather than for the
    // animation, which may not have started yet.
    await waitFor(() => {
      const paneRect = pane.getBoundingClientRect();

      expect(paneRect.top).toBe(frame.top);
      expect(paneRect.right).toBe(frame.right);
      expect(paneRect.bottom).toBe(
        canvasElement.ownerDocument.documentElement.clientHeight
      );
      expect(handle.getBoundingClientRect().top).toBe(frame.top);
    });

    await userEvent.click(page.getByRole('button', { name: 'Expand' }));
    await waitFor(() =>
      expect(pane.getBoundingClientRect().left).toBe(frame.left)
    );
  },
};

export const Inline: StoryObj<typeof SplitViewPane> = {
  parameters: {
    docs: {
      description: {
        story:
          'Use the inline variant for a persistent details sidebar that sits beside page content and pushes it aside, like deployment details. It has no header, resizing, or Escape-to-close.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(true);
    const [selectedIndex, setSelectedIndex] = useState(0);

    return (
      <div className="flex h-screen bg-surface-level-2">
        <div className="min-w-0 flex-1 overflow-y-auto p-space-6">
          <RunList
            action={
              <Button size="sm" onClick={() => setOpen((value) => !value)}>
                {open ? 'Hide run details' : 'Show run details'}
              </Button>
            }
            onSelect={(index) => {
              setSelectedIndex(index);
              setOpen(true);
            }}
          />
        </div>
        <SplitViewPane open={open} variant="inline">
          <div className="h-full w-96 border-l border-subtle bg-elevated">
            <RunSummary run={runs[selectedIndex]} />
          </div>
        </SplitViewPane>
      </div>
    );
  },
};
