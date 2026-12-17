import { useEffect, useState, type ReactNode } from 'react';

import { expect, fn, within } from 'storybook/test';

import { ArrowRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowRight';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  ChatMessage,
  ChatMessageActions,
  ChatMessageBody,
  ChatMessageEditor,
  ChatTurnDivider,
  type ChatMessageContentBlock,
  type ChatMessageModel,
  type ChatMessageStatus,
} from '.';
import { Button } from '../Button';
import { CopyIconButton } from '../CopyButton';
import { IconButton } from '../IconButton';
import { ImagePreviewBlock } from '../ImagePreviewBlock';
import { MarkdownDisplay } from '../MarkdownDisplay';
import { Text } from '../Text';

interface DemoMessage extends ChatMessageModel {
  timestamp?: ReactNode;
}

const message: DemoMessage = {
  id: 'answer',
  role: 'assistant',
  status: 'completed',
  timestamp: <time dateTime="2026-09-28T09:41:00">9:41 AM</time>,
  content: [
    {
      id: 'answer',
      type: 'text',
      text: 'I found three useful examples. Here is how you can use them in your project.',
    },
  ],
};

const meta = {
  title: 'Components/Chat/ChatMessage',
  component: ChatMessage,
  tags: [
    'autodocs',
    'a11y-test',
    'chat',
    'message',
    'conversation',
    'icon',
    'role',
    'actions',
    'turn',
    'separator',
  ],
  parameters: {
    a11y: { test: 'error' },
    layout: 'centered',
    docs: {
      description: {
        component: [
          '- Compose header, ordered content, and actions.',
          '- Compose metadata and actions in `footer`; hosts own formatting and navigation.',
          '- Pass `status` and `readOnly` to `ChatMessageActions` to hide edit/retry while pending or read-only.',
          '- Pass a `ChatMessageEditor` as `editor` to edit a message in place; it replaces the body and footer until the host clears it.',
          '- The header shows no avatar or name by default; pass `avatar` (`Avatar` props) and `name`, separately and for any role.',
          '- `text` blocks render escaped plain text. Render Markdown answers with `MarkdownDisplay` in a `custom` block.',
          '- Hosts own parsing, safe custom content, streaming, callbacks, and permission checks.',
        ].join('\n'),
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[min(640px,calc(100vw-48px))]">
        <Story />
      </div>
    ),
  ],
  args: { message },
} satisfies Meta<typeof ChatMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

const conversationMessages: DemoMessage[] = [
  {
    id: 'question',
    role: 'user',
    status: 'completed',
    timestamp: <time dateTime="2026-09-30T19:06:00">7:06 PM</time>,
    content: [
      {
        id: 'question-text',
        type: 'text',
        appearance: 'bubble',
        text: 'Help me plan a relaxed weekend by the coast.',
      },
    ],
  },
  {
    id: 'history',
    role: 'assistant',
    status: 'completed',
    timestamp: <time dateTime="2026-09-30T19:07:00">7:07 PM</time>,
    content: [
      {
        id: 'history-text',
        type: 'custom',
        content: (
          <MarkdownDisplay
            content={`Choose a **walkable coastal town** and keep your plans flexible:

- **Saturday morning:** walk a coastal trail.
- **Saturday afternoon:** leave it open for the beach or a quiet café.`}
          />
        ),
      },
    ],
  },
];

const exampleActions = {
  copy: { onClick: fn() },
  edit: { onClick: fn() },
  retry: { onClick: fn() },
  sendNow: { onClick: fn() },
  cancel: { onClick: fn() },
};

function ConversationExample() {
  return (
    <div className="flex flex-col items-center gap-space-5">
      {conversationMessages.map((item, index) => (
        <ChatMessage
          key={item.id}
          isLatest={index === conversationMessages.length - 1}
          message={item}
          footer={
            <>
              <ChatMessageActions actions={{ copy: exampleActions.copy }} />
              <Text as="span" variant="xs" color="quaternary">
                {item.timestamp}
              </Text>
            </>
          }
        />
      ))}
    </div>
  );
}

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '- 13px body, 12px labels, and relaxed line spacing.\n- Soft user bubbles with full-contrast text.',
      },
    },
  },
  render: () => <ConversationExample />,
  play: async ({ canvas, userEvent }) => {
    // An earlier message reveals its hidden footer, without a fade, when an
    // action takes keyboard focus.
    await userEvent.tab();
    const [firstActions] = canvas.getAllByRole('group', {
      name: 'Message actions',
    });
    await expect(
      within(firstActions).getByRole('button', { name: 'Copy message' })
    ).toHaveFocus();
    await expect(firstActions.parentElement).toHaveStyle({ opacity: '1' });
  },
};

export const TurnDivider: Story = {
  parameters: {
    docs: {
      description: { story: '- Label a boundary between conversation turns.' },
    },
  },
  render: () => (
    <div className="flex flex-col gap-space-5">
      <ChatTurnDivider label="Today" />
      <ConversationExample />
    </div>
  ),
};

function MetadataSeparator() {
  return (
    <span aria-hidden="true" className="text-xxs text-quaternary">
      /
    </span>
  );
}

const metadataMessageText =
  'Stay near the waterfront so you can explore on foot. Plan one outing each day, leave time to unwind, and keep a museum or bookshop in mind if it rains.';

export const WithMetadata: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '- A single footer combines timestamp, usage, model, and message actions.',
      },
    },
  },
  args: {
    isLatest: true,
    message: {
      id: 'metadata-example',
      role: 'assistant',
      status: 'completed',
      content: [
        {
          id: 'answer',
          type: 'text',
          text: metadataMessageText,
        },
      ],
    },
    footer: (
      <>
        <Text
          as="span"
          variant="xs"
          color="quaternary"
          className="inline-flex items-center gap-space-1"
        >
          <span className="sr-only">Tokens: </span>16.09K
        </Text>
        <MetadataSeparator />
        <Text as="span" variant="xs" color="quaternary">
          <span className="sr-only">Cost: </span>$0.0033
        </Text>
        <MetadataSeparator />
        <Text
          as="span"
          variant="xs"
          color="quaternary"
          className="inline-flex min-w-0 items-center gap-space-1"
        >
          <span className="sr-only">Model: </span>gpt-5.4-nano
        </Text>
        <ChatMessageActions>
          <CopyIconButton
            copy={metadataMessageText}
            label="Copy message"
            size="xs"
          />
          <IconButton
            size="xs"
            variant="plain"
            color="secondary"
            icon={ArrowRightIcon}
            iconWeight="regular"
            label="View trace"
            onClick={fn()}
          />
        </ChatMessageActions>
      </>
    ),
  },
};

const statuses: ChatMessageStatus[] = [
  'queued',
  'streaming',
  'failed',
  'completed',
];

const revealParagraphs: ChatMessageContentBlock[] = [
  {
    id: 'summary',
    type: 'text',
    text: 'For a relaxed coastal weekend, choose one home base and leave plenty of room to wander.',
  },
  {
    id: 'details',
    type: 'text',
    text: 'Start Saturday with breakfast and a coastal walk. Pick up lunch nearby, then spend the afternoon at the beach or in a café with a view.',
  },
  {
    id: 'recommendation',
    type: 'text',
    text: 'Keep Sunday simple with a short walk before heading home. Leave an hour to pack so the trip ends as calmly as it began.',
  },
];

function ParagraphRevealExample() {
  const [paragraphCount, setParagraphCount] = useState(0);
  const complete = paragraphCount === revealParagraphs.length;

  return (
    <div className="flex flex-col gap-space-3">
      <ChatMessage
        isLatest
        animateParagraphs
        message={{
          ...message,
          id: 'paragraph-reveal',
          status: complete ? 'completed' : 'streaming',
          content: revealParagraphs.slice(0, paragraphCount),
        }}
        footer={
          <ChatMessageActions
            actions={exampleActions}
            status={complete ? 'completed' : 'streaming'}
          />
        }
      />
      <div className="flex gap-space-2">
        <Button
          color="secondary"
          disabled={complete}
          onClick={() =>
            setParagraphCount((count) =>
              Math.min(count + 1, revealParagraphs.length)
            )
          }
        >
          Add paragraph
        </Button>
        <Button
          color="secondary"
          variant="plain"
          disabled={paragraphCount === 0}
          onClick={() => setParagraphCount(0)}
        >
          Restart
        </Button>
      </div>
    </div>
  );
}

export const ParagraphAnimation: Story = {
  parameters: {
    docs: {
      description: {
        story: [
          '- Add complete paragraphs one at a time; existing paragraphs stay still.',
          '- Restart to replay. Reduced-motion preferences disable the fade.',
        ].join('\n'),
      },
    },
  },
  render: () => <ParagraphRevealExample />,
  play: async ({ canvas, userEvent }) => {
    // Finishing the stream must not move the text that's already there.
    const addParagraph = canvas.getByRole('button', { name: 'Add paragraph' });
    await userEvent.click(addParagraph);
    const first = canvas.getByText(/^For a relaxed coastal weekend/);
    const streamingTop = first.getBoundingClientRect().top;
    await userEvent.click(addParagraph);
    await userEvent.click(addParagraph);
    await expect(addParagraph).toBeDisabled();
    await expect(first.getBoundingClientRect().top).toBe(streamingTop);
  },
};

function ActionsExample({
  status = 'completed',
  readOnly = false,
}: {
  status?: ChatMessageStatus;
  readOnly?: boolean;
}) {
  return (
    <ChatMessage
      isLatest
      message={{
        ...message,
        status,
        readOnly,
        content:
          status === 'streaming'
            ? []
            : [
                {
                  id: 'state-description',
                  type: 'text',
                  text: readOnly
                    ? 'This is a read-only message. The readOnly prop is separate from status.'
                    : status === 'queued'
                      ? 'This message is queued; it can be sent now or canceled before it sends.'
                      : status === 'failed'
                        ? 'This is a failed message.'
                        : 'This message completed successfully.',
                },
              ],
      }}
      footer={
        <>
          <ChatMessageActions
            actions={exampleActions}
            status={status}
            readOnly={readOnly}
          />
          <Text as="span" variant="xs" color="quaternary">
            {message.timestamp}
          </Text>
        </>
      }
    />
  );
}

export const StatesAndActions: Story = {
  render: () => (
    <div className="flex flex-col gap-space-5">
      {statuses.map((status) => (
        <ActionsExample key={status} status={status} />
      ))}
      <ActionsExample readOnly />
    </div>
  ),
};

const editingMessages: DemoMessage[] = [
  ...conversationMessages,
  {
    id: 'follow-up',
    role: 'user',
    status: 'completed',
    timestamp: <time dateTime="2026-09-30T19:09:00">7:09 PM</time>,
    content: [
      {
        id: 'follow-up-text',
        type: 'text',
        appearance: 'bubble',
        text: 'Somewhere we can reach by train.',
      },
    ],
  },
  {
    id: 'follow-up-answer',
    role: 'assistant',
    status: 'completed',
    timestamp: <time dateTime="2026-09-30T19:09:00">7:09 PM</time>,
    content: [
      {
        id: 'follow-up-answer-text',
        type: 'custom',
        content: (
          <MarkdownDisplay content="Pick a town on a coastal rail line, so the station is a short walk from the water. Book a stay near the station and you won't need a car all weekend." />
        ),
      },
    ],
  },
];

/** The agent's scripted answer to an edited message, one paragraph at a time. */
const editedReplyParagraphs = [
  'Take a morning train to a small coastal town and leave the car at home.',
  'Spend Saturday on a cliff walk, then keep Sunday open for the beach or a long lunch.',
];

function EditingConversation() {
  const [messages, setMessages] = useState(editingMessages);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reply, setReply] = useState<{ id: string; shown: number } | null>(
    null
  );
  const responding =
    reply !== null && reply.shown < editedReplyParagraphs.length;

  useEffect(() => {
    if (!reply || !responding) return;
    const timer = setTimeout(
      () => setReply({ ...reply, shown: reply.shown + 1 }),
      700
    );
    return () => clearTimeout(timer);
  }, [reply, responding]);

  // Sending an edit replaces the message, drops everything after it, and
  // asks the agent again.
  const sendEdit = (index: number, text: string) => {
    const edited = messages[index];
    const replyId = `reply-${Date.now()}`;
    setMessages([
      ...messages.slice(0, index),
      {
        ...edited,
        content: edited.content.map((block) =>
          block.type === 'text' ? { ...block, text } : block
        ),
      },
      { id: replyId, role: 'assistant', status: 'streaming', content: [] },
    ]);
    setReply({ id: replyId, shown: 0 });
    setEditingId(null);
  };

  return (
    <div className="flex flex-col items-center gap-space-5">
      {messages.map((item, index) => {
        const shown: DemoMessage =
          item.id === reply?.id
            ? {
                ...item,
                status: responding ? 'streaming' : 'completed',
                content: editedReplyParagraphs
                  .slice(0, reply.shown)
                  .map((text, paragraph) => ({
                    id: `${item.id}-${paragraph}`,
                    type: 'text',
                    text,
                  })),
              }
            : item;
        const text = shown.content.find((block) => block.type === 'text')?.text;
        return (
          <ChatMessage
            key={item.id}
            isLatest={index === messages.length - 1}
            animateParagraphs
            message={shown}
            editor={
              editingId === item.id && text !== undefined ? (
                <ChatMessageEditor
                  defaultValue={text}
                  onCancel={() => setEditingId(null)}
                  onSubmit={(value) => sendEdit(index, value)}
                />
              ) : undefined
            }
            footer={
              <>
                <ChatMessageActions
                  status={shown.status}
                  readOnly={responding}
                  actions={{
                    copy: exampleActions.copy,
                    ...(item.role === 'user'
                      ? { edit: { onClick: () => setEditingId(item.id) } }
                      : {}),
                  }}
                />
                {item.timestamp && (
                  <Text as="span" variant="xs" color="quaternary">
                    {item.timestamp}
                  </Text>
                )}
              </>
            }
          />
        );
      })}
    </div>
  );
}

export const Editing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Edit a user message in place. The editor opens at the bubble’s width and grows as you type. Enter sends the edit, which drops the replies after it and asks the agent again. Shift+Enter adds a line, and Escape cancels; focus returns to Edit either way.',
      },
    },
  },
  render: () => <EditingConversation />,
  play: async ({ canvas, userEvent }) => {
    const followUp = canvas.getByRole('article', {
      name: (_, element) =>
        element.textContent?.includes('Somewhere we can reach by train.') ??
        false,
    });
    await userEvent.click(
      within(followUp).getByRole('button', { name: 'Edit message' })
    );
    const field = canvas.getByRole('textbox', { name: 'Edit message' });
    await expect(field).toHaveValue('Somewhere we can reach by train.');

    await userEvent.type(field, ' No more than two hours away.{Enter}');
    await expect(
      canvas.getByText(
        'Somewhere we can reach by train. No more than two hours away.'
      )
    ).toBeVisible();
    await expect(
      canvas.queryByText(/Pick a town on a coastal rail line/)
    ).toBeNull();
    await canvas.findByText(editedReplyParagraphs[1], undefined, {
      timeout: 3000,
    });
  },
};

export const NarrowWidth: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '- Long words, identities, and footers wrap instead of overflowing.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[280px]">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="flex flex-col gap-space-5">
      <ChatMessage
        message={{
          id: 'narrow-question',
          role: 'user',
          status: 'completed',
          content: [
            {
              id: 'narrow-question-text',
              type: 'text',
              appearance: 'bubble',
              text: 'Why does https://example.com/a/really/long/path/without/breaks fail?',
            },
          ],
        }}
      />
      <ChatMessage
        isLatest
        avatar={{ label: 'Research assistant with a long name' }}
        name="Research assistant with a long name"
        message={{
          id: 'narrow-answer',
          role: 'assistant',
          status: 'failed',
          content: [
            {
              id: 'narrow-answer-text',
              type: 'text',
              text: 'The request to that path timed out before the server responded.',
            },
          ],
        }}
        footer={<ChatMessageActions actions={exampleActions} />}
      />
    </div>
  ),
};

const previewImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#4f7cff"/><rect x="24" y="24" width="160" height="16" rx="4" fill="#fff" opacity=".7"/><rect x="24" y="52" width="240" height="10" rx="4" fill="#fff" opacity=".4"/></svg>'
)}`;

export const CustomBody: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '- A host-supplied `ChatMessageBody` aligns with its message, so a short bubble stays on the right under a wider block.',
      },
    },
  },
  render: () => (
    <ChatMessage
      message={{
        id: 'custom-body',
        role: 'user',
        status: 'completed',
        content: [],
      }}
    >
      <ChatMessageBody
        blocks={[
          {
            id: 'custom-body-image',
            type: 'custom',
            content: (
              <ImagePreviewBlock
                src={previewImage}
                altText="Dashboard screenshot"
                caption="dashboard.png"
                className="w-72 max-w-full"
              />
            ),
          },
          {
            id: 'custom-body-text',
            type: 'text',
            appearance: 'bubble',
            text: 'What does this show?',
          },
        ]}
      />
    </ChatMessage>
  ),
};
