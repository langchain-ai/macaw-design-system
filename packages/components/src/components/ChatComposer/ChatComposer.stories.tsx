import { useRef, useState, type ReactNode } from 'react';

import { expect, within } from 'storybook/test';

import { FileIcon } from '@phosphor-icons/react/dist/ssr/File';
import { InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { SparkleIcon } from '@phosphor-icons/react/dist/ssr/Sparkle';
import { StopIcon } from '@phosphor-icons/react/dist/ssr/Stop';
import { WarningIcon } from '@phosphor-icons/react/dist/ssr/Warning';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/ssr/WarningCircle';
import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  ChatComposer,
  ChatComposerAction,
  ChatComposerAttachment,
  ChatComposerAttachmentMenu,
  ChatComposerAttachments,
  ChatComposerInput,
  ChatComposerModelSelect,
  ChatComposerTextarea,
  ChatComposerToolbar,
} from '.';
import type {
  ChatComposerInputSuggestion,
  ChatComposerInputTokenRule,
  ChatComposerInputTrigger,
  ChatComposerInputHandle,
  ChatComposerAttachmentProps,
  ChatComposerAttachmentsProps,
  ChatComposerDrawerIntent,
  ChatComposerProps,
} from '.';
import sampleImage from '../../docs/assets/attachment-preview.png';
import { cn } from '../../utils/cn';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { DropdownMenuItem, DropdownMenuSeparator } from '../DropdownMenu';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import { ThinkingState } from '../ThinkingState';
import { Tooltip } from '../Tooltip';
import { MODEL_OPTIONS } from './stories/modelOptions';

const meta = {
  title: 'Components/Chat/ChatComposer',
  component: ChatComposer,
  tags: [
    'autodocs',
    'chat',
    'composer',
    'prompt',
    'message',
    'send',
    'stop',
    'drawer',
    'input',
    'markdown',
    'code',
    'attachments',
    'upload',
    'model',
    'ai',
  ],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Composable Markdown input with editable code blocks, attachments, model selection, and toolbar slots. Import from `@langchain/macaw-components/ChatComposer`.',
          'Control the draft with `value`/`onChange`; consumers handle sending, uploads, and streaming. Use `action="stop"` with `onStop` during generation.',
          'Use `drawer` for content attached above the editor, such as questions the reader answers before sending; the composer still owns submission. An input ref exposes `focus()` for external controls.',
          'Menu `accept`/`multiple` configure the picker only; validate all files in `onFilesSelected`.',
          '`ChatComposerInput` grows from `minHeight` (40px) to `maxHeight` (240px). Use `ChatComposerTextarea` for a plain-text field with native textarea props.',
          'Enter sends from plain paragraphs; Shift+Enter continues editing; Ctrl/⌘+Enter sends from any block. Three backticks create a code block.',
          'Without `onSubmit`, Enter inserts paragraphs. Otherwise, send shortcuts stay reserved when `submitDisabled` or `action="stop"` blocks sending; Shift+Enter still edits.',
          'Examples use local state only.',
        ].join('\n\n'),
      },
    },
  },
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

interface DemoAttachment extends Pick<
  ChatComposerAttachmentProps,
  | 'name'
  | 'status'
  | 'contentType'
  | 'metadata'
  | 'variant'
  | 'preview'
  | 'size'
> {
  id: string;
}

interface ComposerDemoProps {
  initialDraft?: string;
  initialAttachments?: DemoAttachment[];
  attachmentAppearance?: Pick<ChatComposerAttachmentsProps, 'size' | 'variant'>;
  initialResponding?: boolean;
  initialSending?: boolean;
  initialStopping?: boolean;
  queueWhileRunning?: boolean;
  narrow?: boolean;
  showTools?: boolean;
  disabled?: boolean;
  minHeight?: number;
  maxHeight?: number;
  drawer?: ReactNode;
  drawerIntent?: ChatComposerDrawerIntent;
}

function ToolsToggle() {
  const [enabled, setEnabled] = useState(false);
  const label = enabled ? 'Tools enabled' : 'Tools';

  return (
    <Tooltip title={label}>
      <Button
        type="button"
        size="sm"
        color="secondary"
        variant="plain"
        className="w-6 shrink-0 px-0 @[440px]/composer:w-auto @[440px]/composer:px-space-2"
        aria-label={label}
        aria-pressed={enabled}
        onClick={() => setEnabled(!enabled)}
      >
        <SparkleIcon
          size={16}
          weight={enabled ? 'fill' : 'regular'}
          aria-hidden
        />
        <span className="hidden @[440px]/composer:inline-block">{label}</span>
      </Button>
    </Tooltip>
  );
}

function ComposerDemo({
  initialDraft = '',
  initialAttachments = [],
  attachmentAppearance,
  initialResponding = false,
  initialSending = false,
  initialStopping = false,
  queueWhileRunning = false,
  narrow = false,
  showTools = false,
  disabled = false,
  minHeight,
  maxHeight,
  drawer,
  drawerIntent,
}: ComposerDemoProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [model, setModel] = useState<string | undefined>('claude-sonnet-5-5');
  const [attachments, setAttachments] = useState(initialAttachments);
  const [isResponding, setIsResponding] = useState(initialResponding);
  const [isSending, setIsSending] = useState(initialSending);
  const [isStopping, setIsStopping] = useState(initialStopping);
  const [queuedCount, setQueuedCount] = useState(0);
  const [notice, setNotice] = useState('');
  const [lastMessage, setLastMessage] = useState('');
  const hasPendingAttachments = attachments.some(
    (file) =>
      file.status === 'loading' ||
      file.status === 'uploading' ||
      file.status === 'error'
  );
  const canSubmit =
    Boolean(draft.trim() || attachments.length) && !hasPendingAttachments;

  const stop = () => {
    // Cancellation takes a moment to confirm; Stop shows it as pending.
    setIsStopping(true);
    setTimeout(() => {
      setIsStopping(false);
      setIsResponding(false);
      setNotice('Response stopped. Your draft is preserved.');
    }, 800);
  };
  const actionProps: ChatComposerProps = isSending
    ? { action: 'sending' }
    : isStopping
      ? { action: 'stopping' }
      : isResponding && !queueWhileRunning
        ? { action: 'stop', onStop: stop }
        : { action: 'send' };

  return (
    <div
      className={cn(
        'mx-auto flex w-full min-w-0 flex-col gap-space-4',
        narrow ? 'max-w-80' : 'max-w-2xl'
      )}
    >
      {isResponding && <ThinkingState label="Responding" />}
      {queuedCount > 0 && (
        <Text variant="xs" color="secondary">
          {queuedCount} follow-up messages queued
        </Text>
      )}
      <ChatComposer
        {...actionProps}
        drawer={drawer}
        drawerIntent={drawerIntent}
        disabled={disabled}
        submitDisabled={!canSubmit}
        aria-label="Chat composer"
        onFilesSelected={(files) => {
          setAttachments((current) => [
            ...current,
            ...files.map<DemoAttachment>((file) => ({
              id: crypto.randomUUID(),
              name: file.name,
              contentType: file.type,
              status: 'ready',
            })),
          ]);
          setNotice('Files selected for this demo. No files are uploaded.');
        }}
        onSubmit={() => {
          setLastMessage(draft || '(Attachments only)');
          setDraft('');
          setAttachments([]);
          if (isResponding && queueWhileRunning) {
            setQueuedCount((count) => count + 1);
            setNotice('Follow-up queued in this demo.');
          } else {
            setIsSending(true);
            setNotice('Sending in this demo…');
            setTimeout(() => {
              setIsSending(false);
              setIsResponding(true);
              setNotice('Message sent in this demo. Select Stop to finish.');
            }, 800);
          }
        }}
      >
        {attachments.length > 0 && (
          <ChatComposerAttachments {...attachmentAppearance}>
            {attachments.map(({ id, ...attachment }) => (
              <ChatComposerAttachment
                key={id}
                {...attachment}
                onRemove={() =>
                  setAttachments((current) =>
                    current.filter((item) => item.id !== id)
                  )
                }
              />
            ))}
          </ChatComposerAttachments>
        )}
        <ChatComposerInput
          value={draft}
          onChange={setDraft}
          minHeight={minHeight}
          maxHeight={maxHeight}
          placeholder={
            narrow ? 'Ask a question…' : 'Ask a question or describe a task…'
          }
        />
        <ChatComposerToolbar
          modelSelector={
            <ChatComposerModelSelect
              options={MODEL_OPTIONS}
              value={model}
              onChange={setModel}
            />
          }
          actions={
            queueWhileRunning && isResponding ? (
              <>
                <IconButton
                  type="button"
                  icon={StopIcon}
                  iconWeight="regular"
                  label="Stop response"
                  color="secondary"
                  round
                  size="sm"
                  onClick={stop}
                />
                <ChatComposerAction label="Queue message" />
              </>
            ) : undefined
          }
        >
          <ChatComposerAttachmentMenu size="sm">
            {showTools && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    setAttachments((current) => [
                      ...current,
                      {
                        id: crypto.randomUUID(),
                        name: 'Workspace context',
                        status: 'ready',
                      },
                    ]);
                  }}
                >
                  <Text as="span" variant="sm">
                    Add sample workspace context
                  </Text>
                </DropdownMenuItem>
              </>
            )}
          </ChatComposerAttachmentMenu>
          {showTools && <ToolsToggle />}
        </ChatComposerToolbar>
      </ChatComposer>
      <Text variant="xs" color="quaternary">
        Ctrl/⌘+Enter to send, Shift+Enter for a new line
      </Text>
      <Text variant="xs" color="secondary" role="status">
        {notice}
      </Text>
      {lastMessage && (
        <div className="flex min-w-0 flex-col gap-space-2">
          <Text variant="xs" color="secondary">
            Submitted Markdown
          </Text>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-level-2 p-space-3 font-mono text-xs text-secondary">
            {lastMessage}
          </pre>
        </div>
      )}
    </div>
  );
}

export const Default: Story = {
  tags: ['a11y-test'],
  render: () => <ComposerDemo />,
};

export const ConfigurableHeight: Story = {
  render: () => <ComposerDemo minHeight={120} maxHeight={320} />,
};

export const RichDraft: Story = {
  tags: ['a11y-test'],
  render: () => (
    <ComposerDemo
      initialDraft={
        'Help me improve this **Python function**:\n\n```python\ndef greet(name):\n    return f"Hello, {name}!"\n```\n\n- Handle an empty name\n- Keep the response concise'
      }
    />
  ),
};

export const Toolbar: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-6">
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Regular
        </Text>
        <ComposerDemo
          showTools
          initialDraft="Review the attached instructions and suggest a plan."
        />
      </div>
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Compact (240px)
        </Text>
        <div className="w-60 max-w-full">
          <ComposerDemo showTools initialResponding queueWhileRunning />
        </div>
      </div>
    </div>
  ),
};

export const NarrowWithExtraControls: Story = {
  tags: ['a11y-test'],
  render: () => <ComposerDemo narrow showTools />,
};

export const AttachmentStates: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="mx-auto flex w-full max-w-80 flex-col gap-space-6">
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Files
        </Text>
        <ComposerDemo
          narrow
          initialAttachments={[
            {
              id: 'ready',
              name: 'experiment-results-with-a-long-filename.csv',
              status: 'ready',
            },
            { id: 'uploading', name: 'screenshot.png', status: 'uploading' },
            {
              id: 'error',
              name: 'archive.zip',
              status: 'error',
            },
          ]}
        />
      </div>
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Thumbnails
        </Text>
        <ComposerDemo
          narrow
          attachmentAppearance={{ size: 'md', variant: 'thumbnail' }}
          initialAttachments={[
            {
              id: 'image',
              name: 'reference.png',
              contentType: 'image/png',
              preview: <img src={sampleImage} alt="" />,
              metadata: '340 KB',
            },
            {
              id: 'screenshot',
              name: 'screenshot.png',
              contentType: 'image/png',
              preview: <img src={sampleImage} alt="" />,
              metadata: '520 KB',
            },
            {
              id: 'loading',
              name: 'design-preview.png',
              contentType: 'image/png',
              status: 'loading',
            },
          ]}
        />
      </div>
    </div>
  ),
};

export const WhileSending: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          '`action="sending"` shows a spinner on the send button while a send is pending and blocks the button and send shortcuts. The input and attachments stay usable, so the next message can be drafted.',
      },
    },
  },
  render: () => (
    <ComposerDemo
      initialSending
      initialDraft="Drafting the next message while this one sends…"
    />
  ),
};

export const WhileStreaming: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-6">
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Draft while streaming
        </Text>
        <ComposerDemo
          narrow
          initialResponding
          initialDraft="Here is my follow-up question…"
        />
      </div>
      <div className="flex flex-col gap-space-3">
        <Text variant="sm" weight="medium">
          Queue while streaming
        </Text>
        <ComposerDemo
          showTools
          initialResponding
          queueWhileRunning
          initialDraft="Then add a summary of the results."
        />
      </div>
    </div>
  ),
};

export const WhileStopping: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          '`action="stopping"` shows progress on Stop while a cancellation is pending. Sending stays blocked until the host confirms the stop and returns to `send`.',
      },
    },
  },
  render: () => (
    <ComposerDemo
      initialResponding
      initialStopping
      initialDraft="Drafting a follow-up while the response stops…"
    />
  ),
};

export const Disabled: Story = {
  tags: ['a11y-test'],
  render: () => (
    <ComposerDemo
      disabled
      initialDraft="A saved draft remains visible."
      initialAttachments={[
        { id: 'saved', name: 'context.txt', status: 'ready' },
        {
          id: 'image',
          name: 'reference.png',
          variant: 'thumbnail',
          preview: <img src={sampleImage} alt="" />,
        },
      ]}
    />
  ),
};

export const DisabledWhileResponding: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          'A composer disabled during a response, such as when a usage limit arrives mid-run, still lets the reader stop it. Only the composer’s own parts read `disabled`, so pass it to any controls you add inside the composer.',
      },
    },
  },
  render: () => (
    <ComposerDemo
      disabled
      initialResponding
      initialDraft="Also check the staging deploy"
      drawerIntent="warning"
      drawer={
        <div className="flex items-start gap-space-2 px-space-3 py-space-3">
          <WarningIcon
            size={16}
            weight="regular"
            aria-hidden
            className="shrink-0 text-warning-primary"
          />
          <Text variant="sm">
            <span className="font-medium">Usage limit reached: </span>
            New messages are paused for this workspace. You can still stop the
            current response.
          </Text>
        </div>
      }
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole('button', { name: 'Add attachments' })
    ).toBeDisabled();
    const stop = canvas.getByRole('button', { name: 'Stop response' });
    await expect(stop).toBeEnabled();
    await userEvent.click(stop);
    // The rich input's loading placeholder is also a status, so match the text.
    await expect(
      await canvas.findByText('Response stopped. Your draft is preserved.')
    ).toBeVisible();
  },
};

function PlainTextareaDemo() {
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<string[]>([]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-3">
      <ChatComposer
        aria-label="Chat composer"
        submitDisabled={!draft.trim()}
        onSubmit={(event) => {
          const message = String(new FormData(event.currentTarget).get('q'));
          setSent((current) => [...current, message]);
          setDraft('');
        }}
      >
        <ChatComposerTextarea
          name="q"
          value={draft}
          onChange={setDraft}
          placeholder="Ask a question…"
          onKeyDown={(event) => {
            const recalled = sent.at(-1);
            if (
              event.key === 'ArrowUp' &&
              !draft &&
              recalled &&
              !event.defaultPrevented
            ) {
              event.preventDefault();
              setDraft(recalled);
            }
          }}
        />
        <ChatComposerToolbar>
          <ChatComposerAttachmentMenu />
        </ChatComposerToolbar>
      </ChatComposer>
      <Text variant="xs" color="quaternary">
        Enter to send, Shift+Enter for a new line, Up in an empty field to
        recall the last message
      </Text>
      <Text variant="xs" color="secondary" role="status">
        {sent.length > 0 && `Sent: ${sent.at(-1)}`}
      </Text>
    </div>
  );
}

export const PlainTextarea: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          '`ChatComposerTextarea` is a plain-text field for hosts that rely on the native textarea: its ref and selection, a `name` in form data, or their own key handling. Enter sends unless the host prevents it in `onKeyDown`.',
      },
    },
  },
  render: () => <PlainTextareaDemo />,
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Message' });
    await userEvent.type(field, 'Summarize the last run{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Sent: Summarize the last run'
    );
    await expect(field).toHaveValue('');
    await userEvent.keyboard('{ArrowUp}');
    await expect(field).toHaveValue('Summarize the last run');
  },
};

const FILE_TOKENS: ChatComposerInputTokenRule[] = [
  {
    kind: 'file',
    match: /\[([^\]]+)\]\(([^)]+)\)/,
    render: ({ match }) => (
      <Chip size="xs" variant="subtle" startIcon={FileIcon} title={match[2]}>
        {match[1]}
      </Chip>
    ),
  },
];

const STORY_FILES = [
  'docs/README.md',
  'src/index.ts',
  'src/components/Button.tsx',
  'src/components/Chip.tsx',
];
const FILE_TRIGGERS = ['@'];

function PlainFormatDemo() {
  const inputRef = useRef<ChatComposerInputHandle>(null);
  const [draft, setDraft] = useState('');
  const [trigger, setTrigger] = useState<ChatComposerInputTrigger | null>(null);
  const query = trigger?.query.toLowerCase() ?? '';
  const suggestions: ChatComposerInputSuggestion[] = STORY_FILES.filter(
    (path) => path.toLowerCase().includes(query)
  ).map((path) => ({
    value: path,
    label: path.split('/').at(-1),
    description: path,
    icon: FileIcon,
  }));
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="flex max-w-xl flex-col gap-space-2">
      <ChatComposer
        submitDisabled={!draft.trim()}
        onSubmit={() => {
          setSent((current) => [...current, draft]);
          setDraft('');
        }}
      >
        <ChatComposerInput
          ref={inputRef}
          format="plain"
          tokenRules={FILE_TOKENS}
          triggers={FILE_TRIGGERS}
          onTriggerChange={setTrigger}
          suggestions={suggestions}
          suggestionsLabel="Files"
          suggestionsEmptyText="No matching files"
          onSuggestionSelect={(suggestion) =>
            `[${suggestion.label}](${suggestion.value}) `
          }
          value={draft}
          onChange={setDraft}
          placeholder="Ask about a file…"
          onKeyDown={(event) => {
            const recalled = sent.at(-1);
            if (event.key !== 'ArrowUp' || draft || !recalled) return;
            event.preventDefault();
            inputRef.current?.replaceRange(0, 0, recalled);
          }}
        />
        <ChatComposerToolbar>
          <Button
            type="button"
            variant="plain"
            size="sm"
            onClick={() => {
              const selection = inputRef.current?.getSelection() ?? {
                start: draft.length,
                end: draft.length,
              };
              inputRef.current?.replaceRange(
                selection.start,
                selection.end,
                '[README.md](docs/README.md) '
              );
            }}
          >
            Insert file
          </Button>
        </ChatComposerToolbar>
      </ChatComposer>
      <Text variant="xs" color="quaternary">
        Markdown stays literal. Type @ to mention a file. Up in an empty field
        recalls the last message.
      </Text>
      <Text variant="xs" color="secondary" role="status">
        {sent.length > 0 && `Sent: ${sent.at(-1)}`}
      </Text>
    </div>
  );
}

export const PlainFormat: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          '`format="plain"` keeps the value exactly as typed, with no formatting. `tokenRules` shows matching text, here file links, as atomic chips while `value` keeps the source. `triggers` opens `suggestions` above a word such as `@src`; arrows move, Enter or Tab picks, Escape closes, and the text `onSuggestionSelect` returns replaces the word. `onKeyDown` runs before sending, and the ref reads and replaces ranges of `value` by offset, for message history or inserting text at the caret.',
      },
    },
  },
  render: () => <PlainFormatDemo />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const page = within(canvasElement.ownerDocument.body);
    const field = await canvas.findByRole('textbox', { name: 'Message' });
    await userEvent.click(field);
    await userEvent.keyboard('Use **literal** text{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Sent: Use **literal** text'
    );
    await expect(field.querySelector('strong')).toBeNull();
    await userEvent.keyboard('{ArrowUp}');
    await expect(field).toHaveTextContent('Use **literal** text');
    await userEvent.click(canvas.getByRole('button', { name: 'Insert file' }));
    await expect(
      await within(field).findByTitle('docs/README.md')
    ).toHaveTextContent('README.md');
    await userEvent.keyboard('{Backspace}{Backspace}');
    await expect(field.querySelector('[data-token-kind]')).toBeNull();
    await expect(field).toHaveTextContent('Use **literal** text');
    await userEvent.keyboard(' @comp');
    const files = await page.findByRole('listbox', { name: 'Files' });
    await expect(within(files).getAllByRole('option')).toHaveLength(2);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(
      await within(field).findByTitle('src/components/Chip.tsx')
    ).toHaveTextContent('Chip.tsx');
    await expect(page.queryByRole('listbox')).toBeNull();
  },
};

const DRAWER_EXAMPLES: {
  intent: ChatComposerDrawerIntent;
  title: string;
  message: string;
  icon?: typeof InfoIcon;
  iconClassName?: string;
}[] = [
  {
    intent: 'neutral',
    title: 'Neutral',
    message: 'Answer two questions before the agent continues.',
  },
  {
    intent: 'info',
    title: 'Info',
    message: 'Replies use the workspace knowledge base.',
    icon: InfoIcon,
    iconClassName: 'text-brand-primary',
  },
  {
    intent: 'warning',
    title: 'Warning',
    message: 'This run will edit 14 files in the main branch.',
    icon: WarningIcon,
    iconClassName: 'text-warning-primary',
  },
  {
    intent: 'error',
    title: 'Error',
    message: 'The last tool call failed. Retry or change the request.',
    icon: WarningCircleIcon,
    iconClassName: 'text-error-primary',
  },
];

export const DrawerIntents: Story = {
  tags: ['a11y-test'],
  parameters: {
    docs: {
      description: {
        story:
          '`drawerIntent` sets the drawer surface: `neutral` (default), `info`, `warning`, or `error`. Color alone does not convey severity, so state it in the drawer content too.',
      },
    },
  },
  render: () => (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-space-6">
      {DRAWER_EXAMPLES.map(
        ({ intent, title, message, icon: Icon, iconClassName }) => (
          <ComposerDemo
            key={intent}
            drawerIntent={intent}
            drawer={
              <div className="flex items-start gap-space-2 px-space-3 py-space-3">
                {Icon && (
                  <Icon
                    size={16}
                    weight="regular"
                    aria-hidden
                    className={cn('shrink-0', iconClassName)}
                  />
                )}
                <Text variant="sm">
                  <span className="font-medium">{title}: </span>
                  {message}
                </Text>
              </div>
            }
          />
        )
      )}
    </div>
  ),
};
