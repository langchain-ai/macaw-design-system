import { type ReactNode, useEffect, useState } from 'react';

import { fn } from 'storybook/test';

import { GithubLogoIcon } from '@phosphor-icons/react/dist/ssr/GithubLogo';
import { GlobeIcon } from '@phosphor-icons/react/dist/ssr/Globe';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/ssr/MagnifyingGlass';
import { NotionLogoIcon } from '@phosphor-icons/react/dist/ssr/NotionLogo';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr/PencilSimple';
import { SlackLogoIcon } from '@phosphor-icons/react/dist/ssr/SlackLogo';
import { TerminalIcon } from '@phosphor-icons/react/dist/ssr/Terminal';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  ChatToolCall,
  ChatToolCallGroup,
  ChatToolCallReasoning,
  type ChatToolCallModel,
  type ChatToolCallProps,
} from '.';
import { useSmoothText } from '../../hooks/useSmoothText';
import { Button } from '../Button';
import { formatChatDuration } from '../ChatState';
import { CodeLite } from '../Code/CodeLite';
import { MarkdownDisplay } from '../MarkdownDisplay';
import { Text } from '../Text';

const exampleCall: ChatToolCallModel = {
  id: 'search-1',
  name: 'search_documents',
  status: 'succeeded',
  args: { query: 'Deployment instructions' },
  result: { matches: ['Deployment guide', 'Release checklist'] },
  elapsedMs: 2_400,
};

const invalidSearchCall: ChatToolCallModel = {
  ...exampleCall,
  id: 'invalid',
  args: { query: 42 },
  result: '<script>alert(1)</script>',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

function getSearchToolCallPresentation(
  toolCall: ChatToolCallModel
): Pick<ChatToolCallProps, 'children' | 'icon' | 'summary'> {
  if (!isRecord(toolCall.args) || typeof toolCall.args.query !== 'string') {
    return {};
  }

  const query = toolCall.args.query;
  const result = toolCall.result;
  let matches: string[] | undefined;
  if (result !== undefined) {
    if (!isRecord(result) || !isStringArray(result.matches)) return {};
    matches = result.matches;
  }

  return {
    icon: <MagnifyingGlassIcon size={12} weight="regular" />,
    summary: matches ? `${matches.length} documents found` : query,
    children: (
      <div className="flex flex-col gap-space-2">
        <Text variant="xs" weight="semibold" color="tertiary">
          {query}
        </Text>
        {matches?.map((title, index) => (
          <Text key={index} variant="xs" color="tertiary">
            {title}
          </Text>
        ))}
      </div>
    ),
  };
}

/** Reasoning renders as Markdown, the way ChatThread shows it. */
function ReasoningText({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming?: boolean;
}) {
  return (
    <MarkdownDisplay
      content={content}
      isStreaming={isStreaming}
      textColor="secondary"
      className="text-xs"
    />
  );
}

const variants: NonNullable<ChatToolCallProps['variant']>[] = [
  'default',
  'simple',
];

const inspectToolCall = fn();

const retryPolicyCode = `export function nextDelay(attempt: number, policy: RetryPolicy) {
  if (attempt >= policy.maxAttempts) return null;
  return Math.min(policy.baseMs * 2 ** attempt, policy.capMs);
}`;

function ToolCallVariants({
  children,
}: {
  children: (variant: NonNullable<ChatToolCallProps['variant']>) => ReactNode;
}) {
  return (
    <div className="grid w-full min-w-0 grid-cols-2 items-start gap-space-5">
      {variants.map((variant) => (
        <section key={variant} className="flex min-w-0 flex-col gap-space-2">
          <Text variant="xs" color="tertiary">
            {variant === 'simple' ? 'Simple' : 'Default'}
          </Text>
          {children(variant)}
        </section>
      ))}
    </div>
  );
}

const meta = {
  title: 'Components/Chat/ChatToolCall',
  component: ChatToolCall,
  render: (args) => (
    <ToolCallVariants>
      {(variant) => <ChatToolCall {...args} variant={variant} />}
    </ToolCallVariants>
  ),
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `- Default shows summaries and expandable details; Simple is a status-only row.
- Hosts supply \`onInspect\` for Simple's clickable row, decide whether to open a pane or dialog, and can describe the action with \`inspectLabel\` (default: “View tool details”).
- Every row leads with a 12px single-color icon. Hosts map product or provider icons through \`icon\`; without one the row uses a generic wrench, and \`null\` omits it.
- Succeeded rows show no status; every other state keeps its own icon, so a quiet row means done.
- Hosts validate tool-specific payloads before passing presentation slots; unknown payloads use the generic fallback.
- Preserve content order and stable IDs; \`ChatToolCallGroup\` provides the outer accordion for both variants.`,
      },
    },
  },
  tags: [
    'autodocs',
    'a11y-test',
    'chat',
    'tool',
    'tool-call',
    'disclosure',
    'status',
    'reasoning',
  ],
  args: {
    toolCall: exampleCall,
    onInspect: inspectToolCall,
    onExpandedChange: fn(),
  },
  argTypes: {
    variant: { control: false },
    onInspect: { control: false },
    toolCall: { control: 'object' },
    defaultExpanded: { control: 'boolean' },
    expanded: { control: 'boolean' },
    icon: { control: false },
    summary: { control: false },
    children: { control: false },
  },
  decorators: [
    (Story, context) => (
      <div
        className={
          context.parameters.layout === 'fullscreen'
            ? 'mx-auto w-full max-w-7xl p-space-4'
            : 'w-[50rem] max-w-full'
        }
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChatToolCall>;

export default meta;
type Story = StoryObj<typeof meta>;

interface DefaultRow {
  toolCall: ChatToolCallModel;
  label: string;
  icon?: ReactNode;
  summary?: string;
  details?: ReactNode;
  defaultExpanded?: boolean;
}

const defaultRows: (DefaultRow | 'reasoning')[] = [
  {
    toolCall: {
      id: 'notion-search',
      name: 'notion-search',
      status: 'succeeded',
      args: {
        query: 'Q3 platform roadmap and migration plan for the agent runtime',
      },
      result: {
        results: ['Agent Runtime - Migration RFC', 'Q3 Platform Roadmap'],
      },
      elapsedMs: 1_240,
    },
    label: 'Search Notion',
    icon: <NotionLogoIcon size={12} weight="regular" />,
    summary: 'Q3 platform roadmap and migration plan for the agent runtime',
  },
  {
    toolCall: {
      id: 'notion-fetch',
      name: 'notion-fetch',
      status: 'succeeded',
      args: { id: 'agent-runtime-migration-rfc' },
      result:
        'Retries must respect maxAttempts. Backoff is exponential with a 30s cap.',
      elapsedMs: 640,
    },
    label: 'Read Notion page',
    icon: <NotionLogoIcon size={12} weight="regular" />,
    summary: 'Agent Runtime - Migration RFC',
  },
  {
    toolCall: {
      id: 'search-docs',
      name: 'search_documents',
      status: 'succeeded',
      args: { query: 'retry policy maxAttempts' },
      result: { matches: ['Deployment guide', 'Release checklist'] },
      elapsedMs: 2_400,
    },
    label: 'Search documents',
    icon: <MagnifyingGlassIcon size={12} weight="regular" />,
    summary: '2 documents found',
  },
  'reasoning',
  {
    toolCall: {
      id: 'edit-file',
      name: 'edit_file',
      status: 'succeeded',
      elapsedMs: 85,
    },
    label: 'Edit file',
    icon: <PencilSimpleIcon size={12} weight="regular" />,
    summary: 'packages/runtime/src/scheduler/retryPolicy.ts',
    defaultExpanded: true,
    details: (
      <div className="flex min-w-0 flex-col gap-space-2">
        <Text variant="xs" color="tertiary">
          Stop scheduling once maxAttempts is reached.
        </Text>
        <div className="max-h-60 max-w-full overflow-auto rounded-md bg-surface-level-2 p-space-2 [overflow-wrap:anywhere]">
          <CodeLite
            language="typescript"
            value={retryPolicyCode}
            className="text-xxs"
            showGutter={false}
            wrapLines
          />
        </div>
      </div>
    ),
  },
  {
    toolCall: {
      id: 'run-tests',
      name: 'bash',
      status: 'failed',
      args: { command: 'pnpm nx test runtime --testPathPattern=scheduler' },
      error:
        '1 test failed.\nretryPolicy > returns null after maxAttempts\n  Expected: null\n  Received: 30000',
      elapsedMs: 18_300,
    },
    label: 'Run tests',
    icon: <TerminalIcon size={12} weight="regular" />,
    summary: 'pnpm nx test runtime --testPathPattern=scheduler',
  },
  {
    toolCall: {
      id: 'web-search',
      name: 'tavily_web_search',
      status: 'succeeded',
      args: { query: 'exponential backoff cap off-by-one maxAttempts' },
      result: { results: 3 },
      elapsedMs: 3_100,
    },
    label: 'Search the web',
    icon: <GlobeIcon size={12} weight="regular" />,
    summary: 'exponential backoff cap off-by-one maxAttempts',
  },
  {
    toolCall: {
      id: 'get-time',
      name: 'get_current_time',
      status: 'succeeded',
      result: '2026-11-09T15:12:04-08:00',
      elapsedMs: 12,
    },
    label: 'Get current time',
  },
  {
    toolCall: {
      id: 'github-issue',
      name: 'github_create_issue',
      status: 'input-required',
      args: {
        repo: 'langchain-ai/agent-runtime',
        title: 'Retry policy ignores maxAttempts when the backoff hits its cap',
      },
    },
    label: 'Create GitHub issue',
    icon: <GithubLogoIcon size={12} weight="regular" />,
    summary: 'Retry policy ignores maxAttempts when the backoff hits its cap',
  },
  {
    toolCall: {
      id: 'slack-message',
      name: 'slack_write_private_message',
      status: 'running',
      args: { user_email_or_id: 'platform-oncall' },
      elapsedMs: 3_400,
    },
    label: 'Send Slack message',
    icon: <SlackLogoIcon size={12} weight="regular" />,
    summary: '@platform-oncall',
  },
];

export const Default: Story = {
  render: () => (
    <ToolCallVariants>
      {(variant) => (
        <ChatToolCallGroup label="9 tool calls" defaultExpanded>
          {defaultRows.map((row) =>
            row === 'reasoning' ? (
              <ChatToolCallReasoning
                key="reasoning"
                variant={variant}
                onInspect={inspectToolCall}
              >
                <ReasoningText content="The RFC says retries stop at `maxAttempts`, but the scheduler keeps retrying. Checking `retryPolicy.ts` next." />
              </ChatToolCallReasoning>
            ) : (
              <ChatToolCall
                key={row.toolCall.id}
                variant={variant}
                onInspect={inspectToolCall}
                toolCall={row.toolCall}
                label={row.label}
                icon={row.icon}
                summary={row.summary}
                defaultExpanded={row.defaultExpanded}
              >
                {row.details}
              </ChatToolCall>
            )
          )}
        </ChatToolCallGroup>
      )}
    </ToolCallVariants>
  ),
};

const stateCalls: ChatToolCallModel[] = [
  { id: 'pending', name: 'search_documents', status: 'pending' },
  {
    id: 'running',
    name: 'search_documents',
    status: 'running',
    elapsedMs: 1_800,
  },
  exampleCall,
  {
    id: 'failed',
    name: 'search_documents',
    status: 'failed',
    error: 'The request timed out.',
  },
  { id: 'canceled', name: 'search_documents', status: 'canceled' },
  {
    id: 'question',
    name: 'ask_user',
    status: 'input-required',
    args: { question: 'Which environment?' },
  },
];

export const States: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Standalone rows show every status except success. Inside a group, the header carries the running indicator and the success check, so running rows show only their seconds.',
      },
    },
  },
  render: () => (
    <ToolCallVariants>
      {(variant) => {
        const rows = stateCalls.map((toolCall) => (
          <ChatToolCall
            key={toolCall.id}
            toolCall={toolCall}
            variant={variant}
            onInspect={inspectToolCall}
          />
        ));
        return (
          <div className="flex flex-col gap-space-5">
            <div className="flex flex-col gap-space-2">
              <Text variant="xs" color="tertiary">
                Standalone
              </Text>
              <div className="flex flex-col gap-0">{rows}</div>
            </div>
            <div className="flex flex-col gap-space-2">
              <Text variant="xs" color="tertiary">
                In a group
              </Text>
              <ChatToolCallGroup
                label={`${stateCalls.length} tool calls`}
                defaultExpanded
              >
                {rows}
              </ChatToolCallGroup>
            </div>
          </div>
        );
      }}
    </ToolCallVariants>
  ),
};

export const ToolContent: Story = {
  render: () => (
    <ToolCallVariants>
      {(variant) => (
        <div className="flex flex-col">
          <ChatToolCall
            variant={variant}
            label="Custom display"
            onInspect={inspectToolCall}
            toolCall={exampleCall}
            {...getSearchToolCallPresentation(exampleCall)}
            defaultExpanded
          />
          <ChatToolCall
            variant={variant}
            label="Unknown tool"
            onInspect={inspectToolCall}
            toolCall={{
              id: 'unknown',
              name: 'future_tool',
              status: 'succeeded',
              result: '<img src="https://example.invalid/image">',
            }}
            defaultExpanded
          />
          <ChatToolCall
            variant={variant}
            label="Invalid data"
            onInspect={inspectToolCall}
            toolCall={invalidSearchCall}
            {...getSearchToolCallPresentation(invalidSearchCall)}
            defaultExpanded
          />
        </div>
      )}
    </ToolCallVariants>
  ),
};

const iconCalls: {
  toolCall: ChatToolCallModel;
  label: string;
  icon?: ChatToolCallProps['icon'];
  summary?: string;
}[] = [
  {
    toolCall: { id: 'notion', name: 'notion-search', status: 'succeeded' },
    label: 'Search Notion',
    icon: <NotionLogoIcon size={12} weight="regular" />,
    summary: 'Q3 platform roadmap',
  },
  {
    toolCall: {
      id: 'github',
      name: 'github_create_issue',
      status: 'input-required',
    },
    label: 'Create GitHub issue',
    icon: <GithubLogoIcon size={12} weight="regular" />,
    summary: 'Retry policy ignores maxAttempts',
  },
  {
    toolCall: {
      id: 'slack',
      name: 'slack_write_private_message',
      status: 'running',
      elapsedMs: 3_400,
    },
    label: 'Send Slack message',
    icon: <SlackLogoIcon size={12} weight="regular" />,
    summary: '@platform-oncall',
  },
  {
    toolCall: { id: 'web', name: 'tavily_web_search', status: 'failed' },
    label: 'Search the web',
    icon: <GlobeIcon size={12} weight="regular" />,
    summary: 'exponential backoff cap',
  },
  {
    toolCall: { id: 'time', name: 'get_current_time', status: 'succeeded' },
    label: 'Get current time',
  },
];

export const Icons: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Hosts pass product or provider marks as single-color 12px icons. Tools without a mapping fall back to the wrench, so every row keeps the same leading column.',
      },
    },
  },
  render: () => (
    <ToolCallVariants>
      {(variant) => (
        <ChatToolCallGroup label="5 tool calls" defaultExpanded>
          {iconCalls.map(({ toolCall, label, icon, summary }) => (
            <ChatToolCall
              key={toolCall.id}
              variant={variant}
              onInspect={inspectToolCall}
              toolCall={toolCall}
              label={label}
              icon={icon}
              summary={summary}
            />
          ))}
        </ChatToolCallGroup>
      )}
    </ToolCallVariants>
  ),
};

export const TrailingMetadata: Story = {
  render: () => (
    <div className="flex w-[28rem] max-w-full flex-col gap-0.5">
      <ChatToolCall
        toolCall={{
          id: 'edit',
          name: 'edit_file',
          status: 'succeeded',
          args: { file_path: 'src/retry.ts' },
        }}
        icon={<PencilSimpleIcon size={12} weight="regular" />}
        label="Edit"
        summary="src/retry.ts"
        meta={
          <Text
            as="span"
            variant="xs"
            color="tertiary"
            className="tabular-nums"
          >
            +12 −3
          </Text>
        }
      />
      <ChatToolCall
        toolCall={{
          id: 'slack',
          name: 'send_message',
          status: 'succeeded',
          args: { channel: '#releases' },
        }}
        icon={<SlackLogoIcon size={12} weight="regular" />}
        label="Message"
        summary="#releases"
        meta={
          <Button size="xs" variant="plain" color="secondary">
            Open thread
          </Button>
        }
      />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          '`meta` holds short trailing details such as an edit count or a link. It sits outside the row toggle, so it can be a link or button.',
      },
    },
  },
};

const streamingReasoning = `**Bounding the retry delay**

The retry policy should cap the delay so a long outage doesn't stall the queue. Two options are on the table:

- **Exponential backoff:** \`baseMs * 2 ** attempt\`, which grows quickly after the fifth attempt.
- **Fixed ceiling:** \`capMs\`, 30s in the RFC, which keeps the worst case predictable.

**Choosing a combination**

Combining them, \`Math.min(capMs, baseMs * 2 ** attempt)\`, keeps early retries fast and late ones bounded. Adding full jitter spreads retries from many workers so they don't arrive together after an outage.

**Checking the tests**

The existing tests assert exact delays, so they need a seeded random source once jitter is in. The integration test for the queue should still pass, since it only checks that the job eventually succeeds.`;

const REASONING_WORDS = streamingReasoning.split(/(?<=\s)/);

// Irregular bursts, like a real stream: a few words to a few lines at a time.
const REASONING_BURSTS = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  const bursts: { words: number; delayMs: number }[] = [];
  for (let sent = 0; sent < REASONING_WORDS.length;) {
    const words = 2 + Math.floor(random() * 28);
    bursts.push({ words, delayMs: 120 + Math.floor(random() * 380) });
    sent += words;
  }
  return bursts;
})();

function StreamingReasoningExample() {
  const [burst, setBurst] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);
  const sent = REASONING_BURSTS.slice(0, burst).reduce(
    (total, { words }) => total + words,
    0
  );
  const arrived = REASONING_WORDS.slice(0, sent).join('');
  const live = burst < REASONING_BURSTS.length;
  useEffect(() => {
    if (!live) {
      setElapsedMs(Date.now() - startedAt);
      return;
    }
    const timeout = setTimeout(
      () => setBurst((count) => count + 1),
      REASONING_BURSTS[burst].delayMs
    );
    return () => clearTimeout(timeout);
  }, [burst, live, startedAt]);
  const { text, revealing } = useSmoothText(arrived, live);
  const streaming = live || revealing;
  const [readerChoice, setReaderChoice] = useState<boolean>();

  return (
    <div className="flex w-[28rem] max-w-full flex-col gap-space-2">
      <ChatToolCallReasoning
        key={startedAt}
        status={streaming ? 'streaming' : 'completed'}
        label={
          streaming
            ? 'Thinking'
            : `Thought for ${formatChatDuration(elapsedMs)}`
        }
        expanded={readerChoice ?? true}
        onExpandedChange={setReaderChoice}
        limitHeight
      >
        <ReasoningText content={text} isStreaming={streaming} />
      </ChatToolCallReasoning>
      <Text variant="xs" color="secondary">
        The answer starts here once the reasoning ends.
      </Text>
      <Button
        size="xs"
        variant="outlined"
        className="self-start"
        disabled={streaming}
        onClick={() => {
          setBurst(0);
          setStartedAt(Date.now());
          setReaderChoice(undefined);
        }}
      >
        Replay
      </Button>
    </div>
  );
}

export const ReasoningWhileStreaming: Story = {
  render: () => <StreamingReasoningExample />,
  parameters: {
    docs: {
      description: {
        story:
          'Text arrives in irregular bursts and `useSmoothText` reveals it a word at a time. The host keeps reasoning open after it streams, as `ChatThread` does, until the reader toggles it. With `limitHeight` the body is a short window that follows the newest text; when it ends, it shows the start with **Show all**.',
      },
    },
  },
};

function WorkSummaryExample() {
  const [running, setRunning] = useState(true);
  const [startedAt] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timeout = setTimeout(() => setRunning(false), 4_000);
    return () => clearTimeout(timeout);
  }, [running]);

  return (
    <div className="w-[28rem] max-w-full">
      <ChatToolCallGroup
        label={
          running
            ? 'Working'
            : `Worked for ${formatChatDuration(4_000)} · 3 actions`
        }
        showElapsed
        startedAt={startedAt}
      >
        <ChatToolCall
          toolCall={{ ...exampleCall, id: 'w1' }}
          icon={<MagnifyingGlassIcon size={12} weight="regular" />}
        />
        <ChatToolCallReasoning status="completed">
          <ReasoningText content="Two results mention `retryPolicy`." />
        </ChatToolCallReasoning>
        <ChatToolCall
          toolCall={{
            id: 'w2',
            name: 'run_tests',
            status: running ? 'running' : 'succeeded',
            args: { path: 'tests/retry.test.ts' },
          }}
          icon={<TerminalIcon size={12} weight="regular" />}
        />
      </ChatToolCallGroup>
    </div>
  );
}

export const WorkSummary: Story = {
  render: () => <WorkSummaryExample />,
  parameters: {
    docs: {
      description: {
        story:
          "Summarize a turn's work in one group: a live timer while rows run (`showElapsed` with `startedAt`), then a label such as “Worked for 4s · 3 actions” built with `formatChatDuration`.",
      },
    },
  },
};

export const HostStatus: Story = {
  render: () => (
    <div className="w-[28rem] max-w-full">
      <ChatToolCallGroup
        label={`Worked for ${formatChatDuration(6_000)} · 2 actions`}
        succeeded={false}
        defaultExpanded
      >
        <ChatToolCall
          toolCall={exampleCall}
          icon={<MagnifyingGlassIcon size={12} weight="regular" />}
        />
        <Text as="p" variant="xs" color="error" className="px-space-1">
          Worker failed: build timed out
        </Text>
      </ChatToolCallGroup>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The header check counts only `ChatToolCall` rows. When the group holds another row that failed, pass `succeeded={false}` so the header shows no check.',
      },
    },
  },
};

export const NarrowWidth: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Long names and summaries truncate without forcing the conversation wider. Each column is 16rem wide. Expand the default row to verify wrapped detail content.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-[33.5rem] min-w-0">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <ToolCallVariants>
      {(variant) => (
        <ChatToolCall
          variant={variant}
          onInspect={inspectToolCall}
          toolCall={{
            id: 'narrow-search',
            name: 'search_documents_with_a_very_long_tool_name',
            status: 'succeeded',
            args: { query: 'A long deployment readiness query' },
            result:
              'A long response that wraps within the available detail width.',
          }}
          summary="A long summary that stays within a narrow conversation"
          defaultExpanded
        />
      )}
    </ToolCallVariants>
  ),
};
