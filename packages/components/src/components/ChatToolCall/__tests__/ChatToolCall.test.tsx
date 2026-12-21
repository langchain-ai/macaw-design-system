import { type ReactElement, type ReactNode, useState } from 'react';

import { renderToStaticMarkup } from 'react-dom/server';

import { LightbulbIcon } from '@phosphor-icons/react/dist/ssr/Lightbulb';
import { NotionLogoIcon } from '@phosphor-icons/react/dist/ssr/NotionLogo';
import { SlackLogoIcon } from '@phosphor-icons/react/dist/ssr/SlackLogo';
import { WrenchIcon } from '@phosphor-icons/react/dist/ssr/Wrench';
import { TooltipProvider } from '@radix-ui/react-tooltip';

import {
  ChatToolCall,
  ChatToolCallGroup,
  ChatToolCallReasoning,
  type ChatToolCallProps,
} from '..';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '../../../test-utils';
import { Button } from '../../Button';
import type {
  ChatToolCallModel,
  ChatToolCallStatus,
} from '../ChatToolCall.types';

const call: ChatToolCallModel = {
  id: 'ask-1',
  name: 'ask_user',
  status: 'input-required',
  args: { question: 'Which environment?' },
};

const variants: NonNullable<ChatToolCallProps['variant']>[] = [
  'default',
  'simple',
];

const renderOptions = { withProviders: false, wrapper: TooltipProvider };

function HostOwnedInspection() {
  const [inspecting, setInspecting] = useState(false);
  return (
    <>
      <ChatToolCall
        toolCall={call}
        variant="simple"
        onInspect={() => setInspecting(true)}
      >
        Tool details
      </ChatToolCall>
      {inspecting && (
        <section aria-label="Detailed trace">Host-owned trace pane</section>
      )}
      <Button>Next action</Button>
    </>
  );
}

describe('ChatToolCall', () => {
  it('keeps simple status-only even when summaries, details, and expansion are supplied', () => {
    const toolCall = { ...call, args: 'Fallback argument' };
    const { rerender } = render(
      <ChatToolCall
        toolCall={toolCall}
        variant="simple"
        summary="Host summary"
        defaultExpanded
      >
        Details
      </ChatToolCall>,
      renderOptions
    );
    expect(screen.queryByText('Host summary')).not.toBeInTheDocument();
    expect(screen.queryByText('Details')).not.toBeInTheDocument();

    rerender(
      <ChatToolCall toolCall={toolCall} variant="simple" expanded>
        Details
      </ChatToolCall>
    );
    expect(screen.queryByText('Fallback argument')).not.toBeInTheDocument();
    expect(screen.getByText('ask_user')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Needs input');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'ask_user details', hidden: true })
    ).not.toBeInTheDocument();
  });

  const summaryCases: {
    name: string;
    summary?: ReactNode;
    expected: string | null;
  }[] = [
    {
      name: 'host summary overrides the argument preview',
      summary: 'Host summary',
      expected: 'Host summary',
    },
    {
      name: 'host null omits the summary',
      summary: null,
      expected: null,
    },
    {
      name: 'undefined summary uses the argument preview',
      expected: 'Fallback argument',
    },
  ];

  it.each(summaryCases)('$name', ({ summary, expected }) => {
    render(
      <ChatToolCall
        toolCall={{ ...call, args: 'Fallback argument' }}
        summary={summary}
      >
        Details
      </ChatToolCall>,
      renderOptions
    );
    for (const label of ['Host summary', 'Fallback argument']) {
      if (label === expected) {
        expect(screen.getByText(label)).toBeVisible();
      } else {
        expect(screen.queryByText(label)).not.toBeInTheDocument();
      }
    }
    expect(
      screen.getByRole('button', { name: 'Details for ask_user' })
    ).toHaveAccessibleDescription(expected ?? '');
  });

  const detailsCases: {
    name: string;
    children?: ReactNode;
    expected: string | null;
  }[] = [
    {
      name: 'host details override the generic view',
      children: 'Host details',
      expected: 'Host details',
    },
    {
      name: 'host null omits details',
      children: null,
      expected: null,
    },
    {
      name: 'undefined details use the generic view',
      expected: 'No response provided',
    },
  ];

  it.each(detailsCases)('$name', ({ children, expected }) => {
    render(
      <ChatToolCall toolCall={call} defaultExpanded>
        {children}
      </ChatToolCall>,
      renderOptions
    );
    if (expected === null) {
      expect(
        screen.queryByRole('button', { name: 'Details for ask_user' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'ask_user details' })
      ).not.toBeInTheDocument();
    } else {
      const details = screen.getByRole('region', { name: 'ask_user details' });
      expect(details).toBeVisible();
      expect(within(details).getByText(expected)).toBeVisible();
      for (const label of ['Host details', 'No response provided']) {
        if (label !== expected) {
          expect(within(details).queryByText(label)).not.toBeInTheDocument();
        }
      }
    }
  });

  const statuses: ChatToolCallStatus[] = [
    'pending',
    'running',
    'failed',
    'canceled',
    'input-required',
  ];
  it.each(statuses)(
    'uses compact status and shows seconds only while running (%s)',
    (status) => {
      render(
        <ChatToolCall toolCall={{ ...call, status, elapsedMs: 65_900 }} />,
        renderOptions
      );
      const announcement = screen.getByRole('status');
      expect(announcement).not.toBeEmptyDOMElement();
      expect(announcement).toHaveAttribute('aria-live', 'polite');
      if (status === 'running') {
        const timer = screen.getByRole('timer', { name: 'Elapsed time' });
        expect(timer).toBeVisible();
        expect(timer).toHaveTextContent('65s');
        expect(announcement).not.toContainElement(timer);
      } else {
        expect(screen.queryByRole('timer')).not.toBeInTheDocument();
      }
    }
  );

  it.each(variants)(
    'keeps a visually hidden status for a succeeded call in %s',
    (variant) => {
      render(
        <ChatToolCall
          variant={variant}
          toolCall={{ ...call, status: 'succeeded', elapsedMs: 65_900 }}
        />,
        renderOptions
      );
      const announcement = screen.getByRole('status');
      expect(announcement).toHaveTextContent('Succeeded');
      expect(announcement.closest('.sr-only')).not.toBeNull();
      expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    }
  );

  it('announces completion through the same live region', () => {
    const { rerender } = render(
      <ChatToolCall toolCall={{ ...call, status: 'running' }} />,
      renderOptions
    );
    const announcement = screen.getByRole('status');
    expect(announcement).toHaveTextContent('Running');

    rerender(<ChatToolCall toolCall={{ ...call, status: 'succeeded' }} />);
    expect(screen.getByRole('status')).toBe(announcement);
    expect(announcement).toHaveTextContent('Succeeded');
  });

  it.each(variants)('hides seconds when paused or settled in %s', (variant) => {
    const { rerender } = render(
      <ChatToolCall
        variant={variant}
        toolCall={{ ...call, status: 'running', elapsedMs: 2_400 }}
      />,
      renderOptions
    );
    expect(screen.getByRole('timer')).toHaveTextContent('2s');

    rerender(
      <ChatToolCall
        variant={variant}
        toolCall={{ ...call, status: 'input-required', elapsedMs: 2_400 }}
      />
    );
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();

    rerender(
      <ChatToolCall
        variant={variant}
        toolCall={{ ...call, status: 'running', elapsedMs: 3_400 }}
      />
    );
    expect(screen.getByRole('timer')).toHaveTextContent('3s');

    rerender(
      <ChatToolCall
        variant={variant}
        toolCall={{ ...call, status: 'succeeded', elapsedMs: 3_400 }}
      />
    );
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it.each(['click', '{Enter}', ' '])(
    'lets the host inspect a simple row via %s without inline expansion',
    async (activation) => {
      const { user } = render(<HostOwnedInspection />, renderOptions);
      const row = screen.getByRole('button', {
        name: 'ask_user tool call: View tool details',
      });
      expect(row).toBeVisible();
      expect(row).not.toHaveAttribute('aria-expanded');
      expect(screen.getByRole('status')).toHaveTextContent('Needs input');
      expect(
        screen.queryByRole('region', { name: 'Detailed trace' })
      ).not.toBeInTheDocument();

      if (activation === 'click') {
        await user.click(screen.getByText('ask_user'));
      } else {
        await user.tab();
        expect(row).toHaveFocus();
        await user.keyboard(activation);
      }

      expect(
        screen.getByRole('region', { name: 'Detailed trace' })
      ).toBeVisible();
      expect(screen.queryByText('Tool details')).not.toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    }
  );

  it('has one keyboard target and a row-level inspection tooltip', async () => {
    const { user } = render(<HostOwnedInspection />, renderOptions);
    await user.tab();
    expect(
      screen.getByRole('button', {
        name: 'ask_user tool call: View tool details',
      })
    ).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'View tool details'
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus();
  });

  it('uses a host-provided simple row inspection label', async () => {
    const { user } = render(
      <ChatToolCall
        toolCall={call}
        variant="simple"
        onInspect={() => undefined}
        inspectLabel="Open tool details dialog"
      />,
      renderOptions
    );
    const row = screen.getByRole('button', {
      name: 'ask_user tool call: Open tool details dialog',
    });

    await user.hover(row);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Open tool details dialog'
    );
  });

  it('inspects when clicking the status area of the row', async () => {
    const { user } = render(<HostOwnedInspection />, renderOptions);
    await user.click(screen.getByRole('group', { name: 'Needs input' }));
    expect(
      screen.getByRole('region', { name: 'Detailed trace' })
    ).toBeVisible();
  });

  it('lazily mounts and discloses request and response', async () => {
    const onInspect = vi.fn();
    const { user } = render(
      <ChatToolCall toolCall={call} onInspect={onInspect} />,
      renderOptions
    );
    const disclosure = screen.getByRole('button', {
      name: 'Details for ask_user',
    });
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('region', { name: 'ask_user details' })
    ).not.toBeInTheDocument();
    expect(screen.queryByText('No response provided')).not.toBeInTheDocument();
    await user.click(disclosure);
    expect(onInspect).not.toHaveBeenCalled();
    const details = screen.getByRole('region', { name: 'ask_user details' });
    expect(details).toBeVisible();
    expect(within(details).getByText('No response provided')).toBeVisible();
  });

  it('keeps code and plain text distinct in default details', async () => {
    render(
      <ChatToolCall
        toolCall={{
          ...call,
          status: 'succeeded',
          args: { query: 'Deployment instructions' },
          result: 'The deployment guide is ready.\nNo changes are needed.',
        }}
        defaultExpanded
      />,
      renderOptions
    );
    const request = screen.getByRole('region', { name: 'Request' });
    expect(await within(request).findByText('"query"')).toBeVisible();
    expect(request).toHaveTextContent('"query": "Deployment instructions"');
    expect(within(request).getByRole('table')).toBeVisible();
    const response = screen.getByRole('region', { name: 'Response' });
    expect(response).toHaveTextContent('The deployment guide is ready.');
    expect(response).toHaveTextContent('No changes are needed.');
    expect(within(response).queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps highlighted previews bounded and unsafe content inert', async () => {
    const getter = vi.fn(() => 'secret');
    const toJSON = vi.fn(() => 'replacement');
    const result = {
      markup: '<img src="https://example.invalid">',
      toJSON,
      text: 'x'.repeat(20_000),
    };
    Object.defineProperty(result, 'secret', { get: getter, enumerable: true });
    render(
      <ChatToolCall
        toolCall={{ ...call, status: 'succeeded', result }}
        defaultExpanded
      />,
      renderOptions
    );
    const response = screen.getByRole('region', { name: 'Response' });
    expect(await within(response).findByText('"markup"')).toBeVisible();
    expect(within(response).getByRole('table')).toBeVisible();
    expect(response).toHaveTextContent('<img src=');
    expect(response).toHaveTextContent('https://example.invalid');
    expect(response).toHaveTextContent('[Preview truncated]');
    expect(response).toHaveTextContent('[Accessor omitted]');
    expect(response).toHaveTextContent('[Function omitted]');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(getter).not.toHaveBeenCalled();
    expect(toJSON).not.toHaveBeenCalled();
  });

  it('shows the failure reason in default details', async () => {
    render(
      <ChatToolCall
        toolCall={{
          ...call,
          status: 'failed',
          error: new Error('Connection timed out'),
        }}
        defaultExpanded
      />,
      renderOptions
    );
    const details = screen.getByRole('region', { name: 'ask_user details' });
    const error = within(details).getByRole('region', { name: 'Error' });
    expect(await within(error).findByText('"message"')).toBeVisible();
    expect(error).toBeVisible();
    expect(error).toHaveTextContent('Connection timed out');
  });

  it('renders unknown payloads as escaped text', async () => {
    const { rerender } = render(
      <ChatToolCall
        toolCall={{
          ...call,
          name: '__proto__',
          result: '<img src="https://example.invalid">',
        }}
        defaultExpanded
      />,
      renderOptions
    );
    expect(
      screen.getByText('<img src="https://example.invalid">')
    ).toBeVisible();
    expect(
      await within(screen.getByRole('region', { name: 'Request' })).findByText(
        '"question"'
      )
    ).toBeVisible();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    rerender(
      <ChatToolCall
        toolCall={{
          ...call,
          args: { question: 42 },
          result: '<script>alert(1)</script>',
        }}
        defaultExpanded
      />
    );
    expect(screen.getByText('<script>alert(1)</script>')).toBeVisible();
    expect(
      await within(screen.getByRole('region', { name: 'Request' })).findByText(
        '42'
      )
    ).toBeVisible();
  });

  it('supports controlled expansion and hides an intentionally omitted detail region', async () => {
    const onExpandedChange = vi.fn();
    const { user, rerender } = render(
      <ChatToolCall
        toolCall={call}
        expanded={false}
        onExpandedChange={onExpandedChange}
      />,
      renderOptions
    );
    await user.click(
      screen.getByRole('button', { name: 'Details for ask_user' })
    );
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(
      screen.queryByRole('region', { name: 'ask_user details' })
    ).not.toBeInTheDocument();
    rerender(
      <ChatToolCall
        toolCall={call}
        expanded
        onExpandedChange={onExpandedChange}
      />
    );
    expect(
      screen.getByRole('region', { name: 'ask_user details' })
    ).toBeVisible();
    rerender(
      <ChatToolCall
        toolCall={call}
        expanded
        onExpandedChange={onExpandedChange}
      >
        {null}
      </ChatToolCall>
    );
    expect(
      screen.queryByRole('button', { name: 'Details for ask_user' })
    ).not.toBeInTheDocument();
  });
});

describe('ChatToolCallGroup', () => {
  it('preserves a nested disclosure when the group is collapsed and reopened', async () => {
    const { user } = render(
      <ChatToolCallGroup label="1 tool call" defaultExpanded>
        <ChatToolCall toolCall={call} />
      </ChatToolCallGroup>,
      renderOptions
    );
    await user.click(
      screen.getByRole('button', { name: 'Details for ask_user' })
    );
    const groupTrigger = screen.getByRole('button', { name: '1 tool call' });
    await user.click(groupTrigger);
    expect(
      screen.queryByRole('region', { name: 'ask_user details' })
    ).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('region', { name: 'ask_user details' })
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Details for ask_user' })
    ).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps simple rows inspectable after collapsing and reopening the outer group', async () => {
    const onInspect = vi.fn();
    const { user } = render(
      <ChatToolCallGroup label="1 tool call" defaultExpanded>
        <ChatToolCall toolCall={call} variant="simple" onInspect={onInspect} />
      </ChatToolCallGroup>,
      renderOptions
    );
    const groupTrigger = screen.getByRole('button', { name: '1 tool call' });
    await user.click(groupTrigger);
    expect(
      screen.queryByRole('button', {
        name: 'ask_user tool call: View tool details',
      })
    ).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    const row = screen.getByRole('button', {
      name: 'ask_user tool call: View tool details',
    });
    expect(row).toBeVisible();
    await user.click(row);
    expect(onInspect).toHaveBeenCalledOnce();
    expect(groupTrigger).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ChatToolCallReasoning', () => {
  it.each(variants)(
    'shows reasoning seconds only while streaming in %s',
    (variant) => {
      const { rerender } = render(
        <ChatToolCallReasoning
          variant={variant}
          status="streaming"
          elapsedMs={2_400}
        >
          Public reasoning summary
        </ChatToolCallReasoning>,
        renderOptions
      );
      expect(screen.getByRole('timer')).toHaveTextContent('2s');

      rerender(
        <ChatToolCallReasoning
          variant={variant}
          status="completed"
          elapsedMs={2_400}
        >
          Public reasoning summary
        </ChatToolCallReasoning>
      );
      expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    }
  );

  it('uses compact status and starts default disclosed reasoning closed', async () => {
    const { user } = render(
      <ChatToolCallReasoning status="interrupted" elapsedMs={65_900}>
        <p>Public reasoning summary</p>
      </ChatToolCallReasoning>,
      renderOptions
    );
    const disclosure = screen.getByRole('button', {
      name: 'Reasoning summary',
    });
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByText('Public reasoning summary')
    ).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Interrupted' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Interrupted');
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Public reasoning summary')).toBeVisible();
  });

  it('keeps simple reasoning status-only with host-owned inspection', async () => {
    const onInspect = vi.fn();
    const { user, rerender } = render(
      <ChatToolCallReasoning
        variant="simple"
        status="interrupted"
        expanded
        onInspect={onInspect}
        inspectLabel="Open reasoning details"
      >
        Public reasoning summary
      </ChatToolCallReasoning>,
      renderOptions
    );
    expect(screen.getByText('Reasoning summary')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Interrupted');
    expect(
      screen.queryByText('Public reasoning summary')
    ).not.toBeInTheDocument();
    const row = screen.getByRole('button', {
      name: 'Reasoning summary: Open reasoning details',
    });
    expect(row).toBeVisible();
    await user.click(row);
    expect(onInspect).toHaveBeenCalledOnce();

    rerender(
      <ChatToolCallReasoning variant="simple" defaultExpanded>
        Public reasoning summary
      </ChatToolCallReasoning>
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Public reasoning summary')
    ).not.toBeInTheDocument();
  });
});

function iconPaths(icon: ReactNode) {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(icon);
  return [...root.querySelectorAll('path')]
    .map((path) => path.getAttribute('d'))
    .join();
}

function containsIcon(root: Element, icon: ReactNode) {
  const expected = iconPaths(icon);
  return [...root.querySelectorAll('svg')].some(
    (svg) =>
      [...svg.querySelectorAll('path')]
        .map((path) => path.getAttribute('d'))
        .join() === expected
  );
}

describe('icon column layout', () => {
  const wrench = <WrenchIcon weight="regular" />;

  it('falls back to a wrench, uses a host icon, and omits it for null', () => {
    const { rerender } = render(
      <ChatToolCall toolCall={call} />,
      renderOptions
    );
    const row = () => screen.getByRole('group', { name: 'ask_user tool call' });
    expect(containsIcon(row(), wrench)).toBe(true);

    rerender(
      <ChatToolCall toolCall={call} icon={<svg data-testid="host-icon" />} />
    );
    expect(screen.getByTestId('host-icon')).toBeInTheDocument();
    expect(containsIcon(row(), wrench)).toBe(false);

    rerender(<ChatToolCall toolCall={call} icon={null} />);
    expect(screen.queryByTestId('host-icon')).not.toBeInTheDocument();
    expect(containsIcon(row(), wrench)).toBe(false);
  });

  it.each(variants)('shows the icon in the %s variant', (variant) => {
    render(
      <ChatToolCall
        toolCall={call}
        variant={variant}
        onInspect={() => undefined}
      />,
      renderOptions
    );
    expect(
      containsIcon(
        screen.getByRole('group', { name: 'ask_user tool call' }),
        wrench
      )
    ).toBe(true);
  });

  it('gives reasoning rows a lightbulb', () => {
    render(
      <ChatToolCallReasoning>Public reasoning summary</ChatToolCallReasoning>,
      renderOptions
    );
    expect(
      containsIcon(
        screen.getByRole('group', { name: 'Reasoning summary' }),
        <LightbulbIcon weight="regular" />
      )
    ).toBe(true);
  });

  it('places the caret after the status', () => {
    render(<ChatToolCall toolCall={call} />, renderOptions);
    const row = screen.getByRole('group', { name: 'ask_user tool call' });
    const status = within(row).getByRole('group', { name: 'Needs input' });
    const svgs = row.querySelectorAll('svg');
    const caret = svgs[svgs.length - 1];
    expect(status.compareDocumentPosition(caret)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('toggles details when the label is clicked and unmounts them when closed', async () => {
    const { user } = render(<ChatToolCall toolCall={call} />, renderOptions);
    const disclosure = screen.getByRole('button', {
      name: 'Details for ask_user',
    });
    await user.click(screen.getByText('ask_user'));
    expect(disclosure).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('region', { name: 'ask_user details' })
    ).toBeVisible();

    await user.click(disclosure);
    expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('region', { name: 'ask_user details', hidden: true })
    ).not.toBeInTheDocument();
  });

  it('drops the wrench from the group header and hides collapsed rows', async () => {
    const { user } = render(
      <ChatToolCallGroup label="1 tool call" defaultExpanded>
        <ChatToolCall toolCall={call} icon={null} />
      </ChatToolCallGroup>,
      renderOptions
    );
    const trigger = screen.getByRole('button', { name: '1 tool call' });
    expect(containsIcon(trigger, wrench)).toBe(false);

    const content = document.getElementById(
      trigger.getAttribute('aria-controls') ?? ''
    );
    expect(content).not.toHaveAttribute('hidden');
    await user.click(trigger);
    expect(content).toHaveAttribute('hidden');
    expect(content).toHaveAttribute('inert');
  });
});

describe('ChatToolCallReasoning status', () => {
  it.each(variants)(
    'keeps a visually hidden status once completed in %s',
    (variant) => {
      render(
        <ChatToolCallReasoning variant={variant} status="completed">
          Public reasoning summary
        </ChatToolCallReasoning>,
        renderOptions
      );
      const announcement = screen.getByRole('status');
      expect(announcement).toHaveTextContent('Completed');
      expect(announcement.closest('.sr-only')).not.toBeNull();
    }
  );
});

describe('ChatToolCallGroup success check', () => {
  function Group({ lastStatus }: { lastStatus: ChatToolCallStatus }) {
    return (
      <ChatToolCallGroup label="2 tool calls" defaultExpanded>
        <ChatToolCall
          toolCall={{ id: 'a', name: 'search_documents', status: 'succeeded' }}
        />
        <ChatToolCall
          toolCall={{ id: 'b', name: 'run_tests', status: lastStatus }}
        />
        <ChatToolCallReasoning status="completed">
          Summary
        </ChatToolCallReasoning>
      </ChatToolCallGroup>
    );
  }

  const header = () => {
    const element = screen.getByRole('button', {
      name: '2 tool calls',
    }).parentElement;
    if (!element) throw new Error('Group header not found');
    return element;
  };
  const row = () => screen.getByRole('group', { name: 'run_tests tool call' });

  it('shows one check on the header once every row succeeded', () => {
    render(<Group lastStatus="succeeded" />, renderOptions);
    expect(within(header()).getByRole('status')).toHaveTextContent('Completed');
    const rowStatus = within(row()).getByRole('status');
    expect(rowStatus).toHaveTextContent('Succeeded');
    expect(rowStatus.closest('.sr-only')).not.toBeNull();
  });

  it('moves the running indicator to the header and keeps seconds on the row', () => {
    const { rerender } = render(<Group lastStatus="running" />, renderOptions);
    expect(within(header()).getByRole('status')).toHaveTextContent('Streaming');
    const rowStatus = within(row()).getByRole('status');
    expect(rowStatus).toHaveTextContent('Running');
    expect(row().querySelector('[data-animated]')).toBeNull();
    expect(within(row()).getByRole('timer')).toBeVisible();

    rerender(<Group lastStatus="failed" />);
    expect(within(header()).queryByRole('status')).not.toBeInTheDocument();
    expect(within(row()).getByRole('status')).toHaveTextContent('Failed');

    rerender(<Group lastStatus="succeeded" />);
    expect(within(header()).getByRole('status')).toHaveTextContent('Completed');
  });

  it('lets the host hide the check when another row failed', () => {
    render(
      <ChatToolCallGroup label="2 actions" defaultExpanded succeeded={false}>
        <ChatToolCall
          toolCall={{ id: 'a', name: 'search_documents', status: 'succeeded' }}
        />
        <p>Worker failed</p>
      </ChatToolCallGroup>,
      renderOptions
    );
    const groupHeader = screen.getByRole('button', {
      name: '2 actions',
    }).parentElement;
    if (!groupHeader) throw new Error('Group header not found');
    expect(within(groupHeader).queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the running indicator over a host success status', () => {
    render(
      <ChatToolCallGroup label="Working" running succeeded>
        <ChatToolCall
          toolCall={{ id: 'a', name: 'search_documents', status: 'succeeded' }}
        />
      </ChatToolCallGroup>,
      renderOptions
    );
    const groupHeader = screen.getByRole('button', {
      name: 'Working',
    }).parentElement;
    if (!groupHeader) throw new Error('Group header not found');
    expect(within(groupHeader).getByRole('status')).toHaveTextContent(
      'Streaming'
    );
  });
});

describe('ChatToolCallGroup header icons', () => {
  it('stacks each distinct host icon once and skips the wrench fallback', () => {
    render(
      <ChatToolCallGroup label="4 tool calls" defaultExpanded>
        <ChatToolCall
          toolCall={{ ...call, id: '1' }}
          icon={<NotionLogoIcon />}
        />
        <ChatToolCall
          toolCall={{ ...call, id: '2' }}
          icon={<NotionLogoIcon />}
        />
        <ChatToolCall
          toolCall={{ ...call, id: '3' }}
          icon={<SlackLogoIcon />}
        />
        <ChatToolCall toolCall={{ ...call, id: '4' }} />
      </ChatToolCallGroup>,
      renderOptions
    );
    const trigger = screen.getByRole('button', { name: '4 tool calls' });
    expect(containsIcon(trigger, <NotionLogoIcon />)).toBe(true);
    expect(containsIcon(trigger, <SlackLogoIcon />)).toBe(true);
    expect(containsIcon(trigger, <WrenchIcon weight="regular" />)).toBe(false);
    // Two tiles plus the caret.
    expect(trigger.querySelectorAll('svg')).toHaveLength(3);
  });
});

describe('ChatToolCallGroup content clipping', () => {
  it('does not clip open rows, so outer focus rings stay visible', async () => {
    const { user } = render(
      <ChatToolCallGroup label="1 tool call">
        <ChatToolCall toolCall={call} variant="simple" onInspect={() => {}} />
      </ChatToolCallGroup>,
      renderOptions
    );
    const trigger = screen.getByRole('button', { name: '1 tool call' });
    const clip = document.getElementById(
      trigger.getAttribute('aria-controls') ?? ''
    )?.firstElementChild;
    expect(clip).toHaveClass('overflow-hidden');

    await user.click(trigger);
    expect(clip).not.toHaveClass('overflow-hidden');
  });
});

describe('ChatToolCall trailing metadata', () => {
  it.each(variants)(
    'keeps interactive metadata outside the %s row toggle',
    async (variant) => {
      const onOpen = vi.fn();
      const { user } = render(
        <ChatToolCall
          toolCall={call}
          variant={variant}
          onInspect={variant === 'simple' ? () => {} : undefined}
          meta={
            <Button size="xs" variant="plain" onClick={onOpen}>
              Open thread
            </Button>
          }
        />,
        renderOptions
      );
      const meta = screen.getByRole('button', { name: 'Open thread' });
      const toggle = screen.getByRole('button', {
        name:
          variant === 'simple'
            ? 'ask_user tool call: View tool details'
            : 'Details for ask_user',
      });

      expect(toggle).not.toContainElement(meta);
      await user.click(meta);
      expect(onOpen).toHaveBeenCalledOnce();
      if (variant === 'default') {
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
      }
    }
  );
});

describe('ChatToolCallReasoning while streaming', () => {
  afterEach(() => vi.restoreAllMocks());

  // Text taller than the 9rem cap; only a capped window clips it.
  function mockOverflow() {
    const text = { height: 400 };
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(
      () => text.height
    );
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(
      function (this: HTMLElement) {
        return this.hasAttribute('data-capped')
          ? Math.min(144, text.height)
          : text.height;
      }
    );
    return text;
  }

  function Reasoning({ status }: { status: 'streaming' | 'completed' }) {
    return (
      <ChatToolCallReasoning
        status={status}
        label={status === 'streaming' ? 'Thinking' : 'Thought for 4s'}
        expandWhileStreaming
      >
        Comparing the two plans.
      </ChatToolCallReasoning>
    );
  }

  // Open throughout, as ChatThread keeps it, with the chat window cap.
  function CappedReasoning({ status }: { status: 'streaming' | 'completed' }) {
    return (
      <ChatToolCallReasoning
        status={status}
        label={status === 'streaming' ? 'Thinking' : 'Thought for 4s'}
        defaultExpanded
        limitHeight
      >
        Comparing the two plans.
      </ChatToolCallReasoning>
    );
  }

  it('clips finished reasoning only under the height cap', () => {
    const viewport = (ui: ReactElement) => {
      const { unmount } = render(ui);
      const node = screen.getByText('Comparing the two plans.').parentElement;
      const clipped = node?.closest('.overflow-hidden') ?? null;
      unmount();
      return clipped;
    };
    expect(
      viewport(
        <ChatToolCallReasoning
          label="Thought for 4s"
          status="completed"
          defaultExpanded
        >
          Comparing the two plans.
        </ChatToolCallReasoning>
      )
    ).toBeNull();
    mockOverflow();
    expect(viewport(<CappedReasoning status="completed" />)).not.toBeNull();
  });

  it('traps overscroll only on an overflowing height-capped streaming body', () => {
    const bodyViewport = (ui: ReactElement) => {
      const { unmount } = render(ui, renderOptions);
      const viewport = screen.getByText(
        'Comparing the two plans.'
      ).parentElement;
      const classes = viewport ? Array.from(viewport.classList) : [];
      unmount();
      return classes;
    };

    const uncappedStreaming = bodyViewport(<Reasoning status="streaming" />);
    expect(uncappedStreaming).not.toContain('overflow-y-auto');
    expect(uncappedStreaming).not.toContain('overscroll-contain');

    const shortCappedStreaming = bodyViewport(
      <CappedReasoning status="streaming" />
    );
    expect(shortCappedStreaming).toContain('overflow-y-auto');
    expect(shortCappedStreaming).not.toContain('overscroll-contain');

    mockOverflow();
    const overflowingCappedStreaming = bodyViewport(
      <CappedReasoning status="streaming" />
    );
    expect(overflowingCappedStreaming).toContain('overflow-y-auto');
    expect(overflowingCappedStreaming).toContain('overscroll-contain');
  });

  it('opens while streaming and closes when the reasoning ends', () => {
    const { rerender } = render(
      <Reasoning status="streaming" />,
      renderOptions
    );
    expect(screen.getByRole('button', { name: 'Thinking' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    rerender(<Reasoning status="completed" />);
    expect(
      screen.getByRole('button', { name: 'Thought for 4s' })
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('starts closed when the reasoning already ended', () => {
    render(<Reasoning status="completed" />, renderOptions);
    expect(
      screen.getByRole('button', { name: 'Thought for 4s' })
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a heading-only row without details', () => {
    render(
      <ChatToolCallReasoning status="streaming" expandWhileStreaming>
        {null}
      </ChatToolCallReasoning>,
      renderOptions
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('caps long reasoning after streaming with Show all', async () => {
    mockOverflow();
    const { user } = render(
      <ChatToolCallReasoning status="completed" defaultExpanded limitHeight>
        Comparing the two plans.
      </ChatToolCallReasoning>,
      renderOptions
    );
    await user.click(
      screen.getByRole('button', { name: 'Show all of Reasoning summary' })
    );
    expect(screen.getByRole('button', { name: /^Show less/ })).toBeVisible();
  });

  it('shows all of a capped preview when focus moves into it', async () => {
    mockOverflow();
    const { user } = render(
      <ChatToolCallReasoning status="completed" defaultExpanded limitHeight>
        Long reasoning ending in <a href="https://example.com">a link</a>
      </ChatToolCallReasoning>,
      renderOptions
    );
    await user.tab();
    await user.tab();
    expect(screen.getByRole('link', { name: 'a link' })).toHaveFocus();
    expect(screen.getByRole('button', { name: /^Show less/ })).toBeVisible();
  });

  it('moves focus from the text to Show all when streaming ends', async () => {
    mockOverflow();
    const { rerender, user } = render(
      <CappedReasoning status="streaming" />,
      renderOptions
    );
    await user.tab();
    await user.tab();
    expect(screen.getByRole('group', { name: 'Thinking text' })).toHaveFocus();

    rerender(<CappedReasoning status="completed" />);
    expect(screen.getByRole('button', { name: /^Show all/ })).toHaveFocus();
  });

  it('keeps a scrolled-back reader in a scrollable window when streaming ends', () => {
    mockOverflow();
    const scrollTop = vi.spyOn(HTMLElement.prototype, 'scrollTop', 'get');
    const { rerender } = render(
      <CappedReasoning status="streaming" />,
      renderOptions
    );
    const text = screen.getByRole('group', { name: 'Thinking text' });
    scrollTop.mockReturnValue(200);
    fireEvent.scroll(text);
    scrollTop.mockReturnValue(50);
    fireEvent.scroll(text);

    rerender(<CappedReasoning status="completed" />);
    expect(text).toHaveAccessibleName('Thought for 4s text');
    expect(screen.getByRole('button', { name: /^Show all/ })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('shows the full text without Show all by default', () => {
    mockOverflow();
    render(
      <ChatToolCallReasoning status="completed" defaultExpanded>
        Comparing the two plans.
      </ChatToolCallReasoning>,
      renderOptions
    );
    expect(
      screen.queryByRole('button', { name: /^Show all/ })
    ).not.toBeInTheDocument();
  });

  it('returns focus to the row when its details close around it', async () => {
    mockOverflow();
    function Controlled({ open }: { open: boolean }) {
      return (
        <ChatToolCallReasoning status="completed" expanded={open} limitHeight>
          Comparing the two plans.
        </ChatToolCallReasoning>
      );
    }
    const { rerender, user } = render(<Controlled open />, renderOptions);
    await user.click(screen.getByRole('button', { name: /^Show all/ }));
    expect(screen.getByRole('button', { name: /^Show less/ })).toHaveFocus();

    rerender(<Controlled open={false} />);
    expect(
      screen.getByRole('button', { name: 'Reasoning summary' })
    ).toHaveFocus();
  });

  it('keeps a capped preview when the reader clicks a link in it', async () => {
    mockOverflow();
    const { user } = render(
      <ChatToolCallReasoning status="completed" defaultExpanded limitHeight>
        See <a href="#docs">the docs</a> first.
      </ChatToolCallReasoning>,
      renderOptions
    );
    await user.click(screen.getByRole('link', { name: 'the docs' }));
    expect(screen.getByRole('button', { name: /^Show all/ })).toBeVisible();
  });

  it('shows all on keyboard focus after a pointer released elsewhere', async () => {
    mockOverflow();
    const { user } = render(
      <ChatToolCallReasoning status="completed" defaultExpanded limitHeight>
        Long reasoning ending in <a href="#end">a link</a>
      </ChatToolCallReasoning>,
      renderOptions
    );
    fireEvent.pointerDown(screen.getByText(/Long reasoning/));
    fireEvent.pointerUp(document.body);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('link', { name: 'a link' })).toHaveFocus();
    expect(screen.getByRole('button', { name: /^Show less/ })).toBeVisible();
  });

  it('drops Show less once the text fits under the cap', async () => {
    const text = mockOverflow();
    function Body({ children }: { children: string }) {
      return (
        <ChatToolCallReasoning status="completed" defaultExpanded limitHeight>
          {children}
        </ChatToolCallReasoning>
      );
    }
    const { rerender, user } = render(
      <Body>Long reasoning.</Body>,
      renderOptions
    );
    await user.click(screen.getByRole('button', { name: /^Show all/ }));
    text.height = 100;
    rerender(<Body>Short.</Body>);
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /Show (all|less)/ })
      ).not.toBeInTheDocument()
    );
  });

  it('keeps a focused link reachable when streaming ends', () => {
    mockOverflow();
    function Body({ status }: { status: 'streaming' | 'completed' }) {
      return (
        <ChatToolCallReasoning status={status} defaultExpanded limitHeight>
          Ends with <a href="#source">the source</a>
        </ChatToolCallReasoning>
      );
    }
    const { rerender } = render(<Body status="streaming" />, renderOptions);
    const link = screen.getByRole('link', { name: 'the source' });
    link.focus();

    rerender(<Body status="completed" />);
    expect(link).toHaveFocus();
    expect(
      screen.getByRole('group', { name: 'Reasoning summary text' })
    ).toBeInTheDocument();
  });

  it("keeps the reader's choice once they toggle it", async () => {
    const { rerender, user } = render(
      <Reasoning status="streaming" />,
      renderOptions
    );
    await user.click(screen.getByRole('button', { name: 'Thinking' }));

    rerender(<Reasoning status="completed" />);
    expect(
      screen.getByRole('button', { name: 'Thought for 4s' })
    ).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('ChatToolCallGroup elapsed time', () => {
  it('shows elapsed time in the header only while work runs', () => {
    const group = (status: ChatToolCallStatus) => (
      <ChatToolCallGroup label="Working" showElapsed elapsedMs={8_000}>
        <ChatToolCall toolCall={{ id: 'a', name: 'run_tests', status }} />
      </ChatToolCallGroup>
    );
    const { rerender } = render(group('running'), renderOptions);
    const header = () =>
      screen.getByRole('button', { name: 'Working' }).parentElement!;
    expect(within(header()).getByRole('timer')).toHaveTextContent('8s');

    rerender(group('succeeded'));
    expect(within(header()).queryByRole('timer')).not.toBeInTheDocument();

    // Between calls the host keeps the work running.
    rerender(
      <ChatToolCallGroup label="Working" running showElapsed elapsedMs={9_000}>
        <ChatToolCall
          toolCall={{ id: 'a', name: 'run_tests', status: 'succeeded' }}
        />
      </ChatToolCallGroup>
    );
    expect(within(header()).getByRole('timer')).toHaveTextContent('9s');
  });
});
