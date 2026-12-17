import { renderHook } from '@testing-library/react';

import { ChatThread, useLangGraphChatThread } from '..';
import type { ChatThreadController } from '..';
import {
  awaitingApprovalState,
  completedState,
  emptyState,
  staticStream,
} from '../../../stories/fakeAgentStream';
import { act, render, screen, within } from '../../../test-utils';

function approvalInterrupt(casing: 'camel' | 'snake', requests: number) {
  const actions = Array.from({ length: requests }, (_, index) => ({
    name: 'edit_file',
    args: { file_path: `file-${index}.md`, old_string: 'a', new_string: 'b' },
  }));
  return casing === 'camel'
    ? {
        id: 'approval-1',
        value: {
          actionRequests: actions,
          reviewConfigs: [
            {
              actionName: 'edit_file',
              allowedDecisions: ['approve', 'edit', 'reject'],
            },
          ],
        },
      }
    : {
        id: 'approval-1',
        value: {
          action_requests: actions,
          review_configs: [
            {
              action_name: 'edit_file',
              allowed_decisions: ['approve', 'edit', 'reject'],
            },
          ],
        },
      };
}

describe('useLangGraphChatThread actions', () => {
  it('sends a message, and queues it while a run is active, with stable actions', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ isLoading, messagesKey }) =>
        useLangGraphChatThread(
          staticStream({ ...emptyState, isLoading }, { submit }),
          {
            messagesKey,
          }
        ),
      {
        initialProps: {
          isLoading: false,
          messagesKey: undefined as string | undefined,
        },
      }
    );
    const { actions } = result.current;

    await act(() => actions.send('Hello'));
    expect(submit).toHaveBeenLastCalledWith(
      { messages: [{ type: 'human', content: 'Hello' }] },
      undefined
    );

    rerender({ isLoading: true, messagesKey: 'chat_history' });
    expect(result.current.actions).toBe(actions);
    await act(() => actions.send('And then?'));
    expect(submit).toHaveBeenLastCalledWith(
      { chat_history: [{ type: 'human', content: 'And then?' }] },
      { multitaskStrategy: 'enqueue' }
    );
  });

  it('reports a pending stop until the stream settles it', async () => {
    let settle = () => {};
    const stop = vi.fn(
      () =>
        new Promise<void>((done) => {
          settle = done;
        })
    );
    const { result } = renderHook(() =>
      useLangGraphChatThread(
        staticStream({ ...emptyState, isLoading: true }, { stop })
      )
    );

    let stopping: Promise<void> = Promise.resolve();
    act(() => {
      stopping = result.current.actions.stop();
    });
    expect(result.current.stopping).toBe(true);
    await act(async () => {
      settle();
      await stopping;
    });
    expect(result.current.stopping).toBe(false);
  });

  it('forks from a checkpoint ID on 1.x and a checkpoint object on 0.3.x', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const current = renderHook(() =>
      useLangGraphChatThread(staticStream(emptyState, { submit }), {
        messagesKey: 'chat_history',
      })
    );
    await act(() =>
      current.result.current.actions.fork('Edited', 'checkpoint-1')
    );
    expect(submit).toHaveBeenLastCalledWith(
      { chat_history: [{ type: 'human', content: 'Edited' }] },
      { forkFrom: 'checkpoint-1' }
    );

    const legacyStream = {
      ...staticStream(emptyState, { submit }),
      getMessagesMetadata: () => undefined,
    };
    const legacy = renderHook(() => useLangGraphChatThread(legacyStream));
    await act(() =>
      legacy.result.current.actions.fork('Edited', { checkpoint_id: 'c1' })
    );
    expect(submit).toHaveBeenLastCalledWith(
      { messages: [{ type: 'human', content: 'Edited' }] },
      { checkpoint: { checkpoint_id: 'c1' } }
    );
  });

  it('resumes interrupts paused together in one command', async () => {
    const respondAll = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useLangGraphChatThread(
        staticStream(
          {
            ...emptyState,
            interrupts: [
              { id: 'a', value: 'first' },
              { id: 'b', value: 'second' },
            ],
          },
          { respondAll }
        )
      )
    );
    await act(() => result.current.actions.resume({ a: 'yes', b: 'no' }));
    expect(respondAll).toHaveBeenCalledWith({ a: 'yes', b: 'no' });
  });

  it('times a turn’s work without the wait for an approval', () => {
    vi.useFakeTimers({ now: 0 });
    try {
      const messages = completedState.messages.slice(0, 2);
      const { result, rerender } = renderHook(
        ({ isLoading, interrupts }) =>
          useLangGraphChatThread(
            staticStream({ ...emptyState, messages, isLoading, interrupts })
          ),
        { initialProps: { isLoading: true, interrupts: [] as unknown[] } }
      );
      const turnId = result.current.model.turns[0].id;

      vi.setSystemTime(3_000);
      rerender({
        isLoading: false,
        interrupts: [approvalInterrupt('camel', 1)],
      });
      vi.setSystemTime(60_000);
      rerender({ isLoading: true, interrupts: [] });
      vi.setSystemTime(62_000);
      rerender({ isLoading: false, interrupts: [] });

      const timing = result.current.timings[turnId];
      expect(timing.endedAt! - timing.startedAt).toBe(5_000);
    } finally {
      vi.useRealTimers();
    }
  });

  it('resumes through submit on a stream without respond', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const stream = staticStream(
      { ...emptyState, interrupts: [approvalInterrupt('snake', 1)] },
      { submit }
    );
    delete (stream as { respond?: unknown }).respond;
    const { result } = renderHook(() => useLangGraphChatThread(stream));

    await act(() =>
      result.current.actions.respond('approval-1', [
        { type: 'edit', args: { file_path: 'other.md' } },
      ])
    );
    expect(submit).toHaveBeenCalledWith(null, {
      command: {
        resume: {
          decisions: [
            {
              type: 'edit',
              edited_action: {
                name: 'edit_file',
                args: { file_path: 'other.md' },
              },
            },
          ],
        },
      },
    });
  });

  it('reports the reader’s sent message once it appears in the thread', async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ messages }) =>
        useLangGraphChatThread(
          staticStream({ ...emptyState, messages }, { submit })
        ),
      { initialProps: { messages: [] as unknown[] } }
    );

    await act(() => result.current.actions.send('Hello'));
    expect(result.current.sentMessageId).toBeUndefined();
    rerender({ messages: [{ id: 'h1', type: 'human', content: 'Hello' }] });
    expect(result.current.sentMessageId).toBe('h1');
  });
});

describe('ChatThread with a stream', () => {
  it('keeps an answer with an image outside the work summary', () => {
    render(
      <ChatThread
        stream={staticStream({
          ...emptyState,
          messages: [
            { id: 'h1', type: 'human', content: 'Draw it' },
            {
              id: 'a1',
              type: 'ai',
              content: '',
              tool_calls: [{ id: 'c1', name: 'render', args: {} }],
            },
            { id: 't1', type: 'tool', tool_call_id: 'c1', content: 'ok' },
            {
              id: 'a2',
              type: 'ai',
              content: [
                { type: 'text', text: 'Here is the chart.' },
                { type: 'image_url', image_url: 'data:image/png;base64,AA==' },
              ],
            },
          ],
        })}
      />
    );

    expect(screen.getByRole('button', { name: '1 action' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(screen.getByText('Here is the chart.')).toBeVisible();
    expect(
      screen.getByRole('img', { name: 'Image from the agent' })
    ).toBeVisible();
  });

  it('summarizes finished work and opens it on request', async () => {
    const { user } = render(
      <ChatThread stream={staticStream(completedState)} />
    );
    const summary = screen.getByRole('button', { name: '4 actions' });

    expect(summary).toHaveAttribute('aria-expanded', 'false');
    await user.click(summary);
    expect(summary).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('group', { name: 'researcher tool call' })
    ).toBeVisible();
    expect(screen.getByRole('table')).toBeVisible();
  });

  it('approves a pending request with the interrupt ID', async () => {
    const respond = vi.fn().mockResolvedValue(undefined);
    const { user } = render(
      <ChatThread stream={staticStream(awaitingApprovalState, { respond })} />
    );

    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(respond).toHaveBeenCalledWith(
      { decisions: [{ type: 'approve' }] },
      { interruptId: 'approval-1' }
    );
  });

  it('approves with edited arguments in the graph’s casing', async () => {
    const respond = vi.fn().mockResolvedValue(undefined);
    const { user } = render(
      <ChatThread
        stream={staticStream(
          { ...emptyState, interrupts: [approvalInterrupt('camel', 1)] },
          { respond }
        )}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const field = screen.getByRole('textbox', { name: 'Arguments' });
    await user.clear(field);
    await user.type(field, '{{"file_path": "notes.md"}');
    await user.click(
      screen.getByRole('button', { name: 'Approve with edits' })
    );

    expect(respond).toHaveBeenCalledWith(
      {
        decisions: [
          {
            type: 'edit',
            editedAction: {
              name: 'edit_file',
              args: { file_path: 'notes.md' },
            },
          },
        ],
      },
      { interruptId: 'approval-1' }
    );
  });

  it('keeps invalid edited arguments in the card', async () => {
    const respond = vi.fn();
    const { user } = render(
      <ChatThread
        stream={staticStream(
          { ...emptyState, interrupts: [approvalInterrupt('camel', 1)] },
          { respond }
        )}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const field = screen.getByRole('textbox', { name: 'Arguments' });
    await user.clear(field);
    await user.type(field, 'not json');
    await user.click(
      screen.getByRole('button', { name: 'Approve with edits' })
    );

    expect(respond).not.toHaveBeenCalled();
    expect(field).toHaveAccessibleDescription(
      'Enter the arguments as a JSON object.'
    );
  });

  it('waits for every request paused together before resuming', async () => {
    const respond = vi.fn().mockResolvedValue(undefined);
    const { user } = render(
      <ChatThread
        stream={staticStream(
          { ...emptyState, interrupts: [approvalInterrupt('snake', 2)] },
          { respond }
        )}
      />
    );
    const [first, second] = screen.getAllByRole('form');

    await user.click(within(first).getByRole('button', { name: 'Approve' }));
    expect(respond).not.toHaveBeenCalled();
    expect(first).toHaveTextContent('waiting for 1 more decision');

    await user.click(within(second).getByRole('button', { name: 'Reject' }));
    expect(respond).toHaveBeenCalledOnce();
    expect(respond).toHaveBeenCalledWith(
      { decisions: [{ type: 'approve' }, { type: 'reject' }] },
      { interruptId: 'approval-1' }
    );
  });

  it('resumes the built-in approvals without the ones a host renders', async () => {
    const respond = vi.fn().mockResolvedValue(undefined);
    const hostApproval = { ...approvalInterrupt('snake', 1), id: 'host' };
    const { user } = render(
      <ChatThread
        stream={staticStream(
          {
            ...emptyState,
            interrupts: [approvalInterrupt('snake', 1), hostApproval],
          },
          { respond }
        )}
        renderInterrupt={(interrupt) =>
          interrupt.id === 'host' ? <p>Host approval</p> : undefined
        }
      />
    );

    expect(screen.getByText('Host approval')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(respond).toHaveBeenCalledWith(
      { decisions: [{ type: 'approve' }] },
      { interruptId: 'approval-1' }
    );
  });

  it('places host controls in the composer toolbar', () => {
    render(
      <ChatThread
        stream={staticStream(completedState)}
        modelSelector={<button type="button">Model</button>}
        composerTools={<button type="button">Attach</button>}
        composerActions={<button type="button">Context window</button>}
      />
    );
    for (const name of ['Model', 'Attach', 'Context window', 'Send message']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('stops a run from an empty composer', async () => {
    const stop = vi.fn().mockResolvedValue(undefined);
    const { user } = render(
      <ChatThread
        stream={staticStream({ ...completedState, isLoading: true }, { stop })}
      />
    );
    await user.click(
      await screen.findByRole('button', { name: 'Stop response' })
    );
    expect(stop).toHaveBeenCalledOnce();
  });

  it('shows and cancels a queued message under a custom message key', async () => {
    const cancel = vi.fn().mockResolvedValue(true);
    const { user } = render(
      <ChatThread
        stream={staticStream({ ...completedState, isLoading: true })}
        messagesKey="chat_history"
        selectors={{
          useSubmissionQueue: () => ({
            entries: [
              {
                id: 'queued-1',
                values: {
                  chat_history: [
                    { type: 'human', content: 'Then compare retrievers.' },
                  ],
                },
              },
            ],
            cancel,
          }),
        }}
      />
    );
    expect(screen.getByText('Then compare retrievers.')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Cancel' })
    );
    expect(cancel).toHaveBeenCalledWith('queued-1');
  });

  it('presents tools by name from their original messages and hides the ones a host returns null for', async () => {
    const { user } = render(
      <ChatThread
        stream={staticStream({
          ...emptyState,
          messages: [
            { id: 'h1', type: 'human', content: 'Go' },
            {
              id: 'a1',
              type: 'ai',
              content: '',
              tool_calls: [
                { id: 'search', name: 'web_search', args: { query: 'docs' } },
                { id: 'internal', name: 'log_metric', args: {} },
              ],
            },
            {
              id: 'r1',
              type: 'tool',
              tool_call_id: 'search',
              content: 'Found docs.',
              artifact: { hits: 3 },
            },
          ],
        })}
        tools={{
          // Renderers can read fields Macaw doesn't map, like a tool artifact.
          web_search: (_toolCall, source) => {
            const result = source?.result as
              | { artifact?: { hits: number } }
              | undefined;
            return {
              label: 'Web search',
              summary: `${result?.artifact?.hits ?? 0} hits`,
            };
          },
          log_metric: () => null,
        }}
      />
    );
    // The hidden call doesn't count toward the summary either.
    await user.click(screen.getByRole('button', { name: '1 action' }));
    expect(
      screen.getByRole('group', { name: 'Web search tool call' })
    ).toBeVisible();
    expect(screen.getByText('3 hits')).toBeVisible();
    expect(screen.queryByText('log_metric')).toBeNull();
  });
});

describe('ChatThread with a custom adapter', () => {
  function customThread(
    overrides: Partial<ChatThreadController> = {}
  ): ChatThreadController {
    return {
      model: {
        turns: [
          {
            id: 'turn-1',
            user: {
              message: {
                id: 'turn-1',
                role: 'user',
                status: 'completed',
                content: [
                  {
                    id: 'text',
                    type: 'text',
                    text: 'Find the docs',
                    appearance: 'bubble',
                  },
                ],
              },
              text: 'Find the docs',
              raw: null,
            },
            parts: [
              {
                type: 'text',
                id: 'answer',
                text: 'Here they are.',
                streaming: false,
                source: { message: null },
              },
            ],
            status: 'completed',
            actionCount: 0,
          },
        ],
        interrupts: [],
        queued: [{ id: 'queued-1', text: 'And the changelog?' }],
        status: 'running',
      },
      actions: { send: vi.fn().mockResolvedValue(undefined) },
      ...overrides,
    };
  }

  it('renders without a stream, hiding controls it has no action for', () => {
    render(<ChatThread thread={customThread()} />);

    expect(screen.getByText('Here they are.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Queued messages' })).getByRole(
        'listitem'
      )
    ).toHaveTextContent('And the changelog?');
    // Running, but without `stop` the composer keeps Send.
    expect(screen.getByRole('button', { name: 'Send message' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Stop response' })).toBeNull();
    expect(screen.queryByRole('button', { name: /cancel/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /edit/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Send now' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reorder' })).toBeNull();
  });

  it('sends and reorders queued messages through the adapter', async () => {
    const sendQueuedNow = vi.fn().mockResolvedValue(undefined);
    const moveQueued = vi.fn().mockResolvedValue(undefined);
    const thread = customThread({
      actions: { send: vi.fn(), sendQueuedNow, moveQueued },
    });
    thread.model = {
      ...thread.model,
      queued: [
        { id: 'queued-1', text: 'And the changelog?' },
        { id: 'queued-2', text: 'Then the release notes.' },
      ],
    };
    const { user } = render(<ChatThread thread={thread} />);

    await user.click(screen.getAllByRole('button', { name: 'Send now' })[1]);
    expect(sendQueuedNow).toHaveBeenCalledWith('queued-2');

    screen.getAllByRole('button', { name: 'Reorder' })[0].focus();
    await user.keyboard('{ArrowDown}');
    expect(moveQueued).toHaveBeenCalledWith('queued-1', 1);
  });

  it('answers a request through the adapter’s resume', async () => {
    const resume = vi.fn().mockResolvedValue(undefined);
    const thread = customThread({
      actions: { send: vi.fn(), resume },
    });
    thread.model = {
      ...thread.model,
      queued: [],
      status: 'interrupted',
      interrupts: [
        { kind: 'other', id: 'ask', value: 'Which repo?', raw: null },
      ],
    };
    const { user } = render(<ChatThread thread={thread} />);

    await user.type(screen.getByRole('textbox', { name: 'Response' }), 'docs');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(resume).toHaveBeenCalledWith({ ask: 'docs' });
  });
});

describe('ChatThread progress indicators', () => {
  type Part = ChatThreadController['model']['turns'][number]['parts'][number];
  const source = { message: null };
  const reasoning = (streaming: boolean): Part => ({
    type: 'reasoning',
    id: 'reasoning',
    text: 'Looking for the docs.',
    streaming,
    source,
  });
  const search = (status: 'running' | 'succeeded'): Part => ({
    type: 'tool-call',
    id: 'search',
    toolCall: { id: 'search', name: 'web_search', status, args: {} },
    source,
  });
  const answer = (streaming: boolean): Part => ({
    type: 'text',
    id: 'answer',
    text: 'Here they are.',
    streaming,
    source,
  });

  function threadWith(
    parts: Part[],
    status: 'streaming' | 'completed' = 'streaming'
  ): ChatThreadController {
    return {
      model: {
        turns: [
          {
            id: 'turn-1',
            user: {
              message: {
                id: 'turn-1',
                role: 'user',
                status: 'completed',
                content: [{ id: 'text', type: 'text', text: 'Find the docs' }],
              },
              text: 'Find the docs',
              raw: null,
            },
            parts,
            status,
            actionCount: parts.filter((part) => part.type === 'tool-call')
              .length,
          },
        ],
        interrupts: [],
        queued: [],
        status: status === 'streaming' ? 'running' : 'idle',
      },
      actions: { send: vi.fn() },
    };
  }

  function indicators() {
    return {
      responding: screen.queryByText('Responding'),
      working: screen.queryByRole('button', { name: 'Working' }),
      thinking: screen.queryByText('Thinking'),
    };
  }

  it('shows Responding before the agent produces output', () => {
    render(<ChatThread thread={threadWith([])} />);
    const { responding, working, thinking } = indicators();
    expect(responding).toBeInTheDocument();
    expect(working).toBeNull();
    expect(thinking).toBeNull();
  });

  it('lets streaming reasoning own the progress when there are no actions', () => {
    render(<ChatThread thread={threadWith([reasoning(true)])} />);
    const { responding, working, thinking } = indicators();
    expect(thinking).toBeInTheDocument();
    expect(responding).toBeNull();
    expect(working).toBeNull();
  });

  it('lets the work group own the progress while tools run', () => {
    render(
      <ChatThread thread={threadWith([reasoning(false), search('running')])} />
    );
    const { responding, working } = indicators();
    expect(working).toBeInTheDocument();
    expect(responding).toBeNull();
  });

  it('keeps the reasoning row, open, when the first action joins it', () => {
    const { rerender } = render(
      <ChatThread thread={threadWith([reasoning(true)])} />
    );
    const row = screen.getByRole('button', { name: 'Thinking' });
    rerender(
      <ChatThread thread={threadWith([reasoning(false), search('running')])} />
    );
    // The same element, so its reveal and scroll position carry over.
    expect(screen.getByRole('button', { name: 'Thought process' })).toBe(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens reasoning that first streams after remounting', () => {
    const { rerender } = render(
      <ChatThread thread={threadWith([reasoning(false), search('running')])} />
    );
    rerender(<ChatThread thread={threadWith([reasoning(true)])} />);
    expect(screen.getByRole('button', { name: 'Thinking' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('keeps streamed reasoning open until the turn ends', () => {
    const { rerender } = render(
      <ChatThread thread={threadWith([reasoning(true)])} />
    );
    rerender(
      <ChatThread thread={threadWith([reasoning(false), answer(true)])} />
    );
    const row = screen.getByRole('button', { name: 'Thought process' });
    expect(row).toHaveAttribute('aria-expanded', 'true');

    rerender(
      <ChatThread
        thread={threadWith([reasoning(false), answer(false)], 'completed')}
      />
    );
    expect(row).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows no indicator once the answer streams', () => {
    render(
      <ChatThread thread={threadWith([search('succeeded'), answer(true)])} />
    );
    const { responding, working } = indicators();
    expect(responding).toBeNull();
    expect(working).toBeNull();
    expect(screen.getByRole('button', { name: '1 action' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('keeps Responding while only hidden tools run', () => {
    render(
      <ChatThread
        thread={threadWith([search('running')])}
        tools={{ web_search: () => null }}
      />
    );
    const { responding, working } = indicators();
    expect(responding).toBeInTheDocument();
    expect(working).toBeNull();
  });

  it('shows no indicator between reasoning and the next part', () => {
    render(<ChatThread thread={threadWith([reasoning(false)])} />);
    const { responding, working, thinking } = indicators();
    expect(responding).toBeNull();
    expect(working).toBeNull();
    expect(thinking).toBeNull();
  });

  it('shows a failed turn’s error once', () => {
    const thread = threadWith([search('succeeded')]);
    thread.model.turns[0] = {
      ...thread.model.turns[0],
      status: 'failed',
      error: 'The model provider returned an error.',
    };
    render(<ChatThread thread={thread} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The model provider returned an error.'
    );
    expect(screen.queryByText('Failed')).toBeNull();
    expect(screen.queryByText(/Stopped/)).toBeNull();
    expect(screen.getByRole('button', { name: '1 action' })).toBeVisible();
  });

  it('keeps the Failed label when a failed turn has no error message', () => {
    const thread = threadWith([search('succeeded')]);
    thread.model.turns[0] = { ...thread.model.turns[0], status: 'failed' };
    render(<ChatThread thread={thread} />);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.queryByText(/Stopped/)).toBeNull();
  });

  it('shows no indicator when the answer streams without work', () => {
    render(<ChatThread thread={threadWith([answer(true)])} />);
    const { responding, working, thinking } = indicators();
    expect(responding).toBeNull();
    expect(working).toBeNull();
    expect(thinking).toBeNull();
  });

  it('shows no progress once the turn completes', () => {
    render(
      <ChatThread
        thread={threadWith([search('succeeded'), answer(false)], 'completed')}
      />
    );
    const { responding, working, thinking } = indicators();
    expect(responding).toBeNull();
    expect(working).toBeNull();
    expect(thinking).toBeNull();
    expect(screen.getByRole('button', { name: '1 action' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });
});
