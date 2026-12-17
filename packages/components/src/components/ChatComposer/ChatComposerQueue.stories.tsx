import { useState } from 'react';

import { StopIcon } from '@phosphor-icons/react/dist/ssr/Stop';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  ChatComposer,
  ChatComposerAction,
  ChatComposerInput,
  ChatComposerQueue,
  ChatComposerToolbar,
} from '.';
import type { ChatComposerQueueItem } from '.';
import { ChatPlan, type ChatPlanItem } from '../ChatPlan';
import { IconButton } from '../IconButton';

const plan: ChatPlanItem[] = [
  { id: '1', label: 'Find benchmark papers', status: 'completed' },
  { id: '2', label: 'Summarize findings', status: 'completed' },
  { id: '3', label: 'Compare retrievers', status: 'in-progress' },
  { id: '4', label: 'Write the report', status: 'pending' },
];

const twoQueued: ChatComposerQueueItem[] = [
  { id: 'q1', text: 'Then compare retrievers.' },
  { id: 'q2', text: 'And keep the summary under 200 words.' },
];

const manyQueued: ChatComposerQueueItem[] = [
  ...twoQueued,
  {
    id: 'q3',
    text: 'Also add a table that lists each benchmark with its dataset size, the metric it reports, and the best published score so far.',
  },
  { id: 'q4', text: 'Cite the papers inline.' },
  { id: 'q5', text: 'Then open a PR with the report.' },
];

function QueueDemo({
  initial,
  withPlan = false,
}: {
  initial: ChatComposerQueueItem[];
  withPlan?: boolean;
}) {
  const [queued, setQueued] = useState(initial);
  const [draft, setDraft] = useState('');
  const remove = (id: string) =>
    setQueued((items) => items.filter((item) => item.id !== id));

  const queue = (
    <ChatComposerQueue
      items={queued}
      onSendNow={remove}
      onCancel={remove}
      onMove={(id, toIndex) =>
        setQueued((items) => {
          const moved = items.find((item) => item.id === id);
          if (!moved) return items;
          const next = items.filter((item) => item !== moved);
          next.splice(toIndex, 0, moved);
          return next;
        })
      }
    />
  );

  return (
    <div className="mx-auto w-full max-w-2xl">
      <ChatComposer
        aria-label="Chat composer"
        drawer={
          withPlan ? (
            <>
              <ChatPlan items={plan} presentation="drawer" />
              {queue}
            </>
          ) : (
            queued.length > 0 && queue
          )
        }
        submitDisabled={!draft.trim()}
        onSubmit={() => {
          const text = draft.trim();
          if (!text) return;
          setQueued((items) => [...items, { id: crypto.randomUUID(), text }]);
          setDraft('');
        }}
      >
        <ChatComposerInput
          value={draft}
          onChange={setDraft}
          aria-label="Message"
          placeholder="Queue a follow-up"
        />
        <ChatComposerToolbar
          actions={
            <>
              <IconButton
                type="button"
                icon={StopIcon}
                iconWeight="regular"
                label="Stop response"
                color="secondary"
                round
                size="sm"
              />
              <ChatComposerAction label="Queue message" />
            </>
          }
        />
      </ChatComposer>
    </div>
  );
}

const meta = {
  title: 'Components/Chat/ChatComposerQueue',
  component: ChatComposerQueue,
  tags: [
    'autodocs',
    'chat',
    'composer',
    'queue',
    'queued',
    'follow-up',
    'reorder',
    'drag',
    'ai',
  ],
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    docs: {
      description: {
        component: [
          'Messages queued behind a running agent, shown in `ChatComposer`’s `drawer`. Import from `@langchain/macaw-components/ChatComposer`.',
          'Each row can be sent now, canceled, or reordered by dragging its grip or with the Up and Down arrow keys. Leave out `onSendNow`, `onCancel`, or `onMove` to hide that control. The header collapses the list to the count and the next message. The queue renders nothing when empty. `ChatThread` shows it automatically for `model.queued`.',
        ].join('\n\n'),
      },
    },
  },
  args: { items: twoQueued },
} satisfies Meta<typeof ChatComposerQueue>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <QueueDemo initial={twoQueued} />,
  parameters: {
    docs: {
      description: {
        story:
          'Send a message to add it to the queue. Hover a row to show its grip.',
      },
    },
  },
};

export const ManyQueued: Story = {
  render: () => <QueueDemo initial={manyQueued} />,
  parameters: {
    docs: {
      description: {
        story:
          'Long messages truncate to one line, with the full text in a tooltip. After about three rows the list scrolls.',
      },
    },
  },
};

export const WithPlan: Story = {
  render: () => <QueueDemo initial={twoQueued} withPlan />,
  parameters: {
    docs: {
      description: {
        story:
          'Stacked with the plan in the same drawer, next to the input that adds to it.',
      },
    },
  },
};

export const ReadOnly: Story = {
  args: { items: twoQueued },
  parameters: {
    docs: {
      description: {
        story: 'Without handlers the queue only lists what will send.',
      },
    },
  },
};
