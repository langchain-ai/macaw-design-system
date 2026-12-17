import { createRef, useState } from 'react';

import { render, screen, within } from '../../../test-utils';
import { Button } from '../../Button';
import {
  ChatMessage,
  ChatMessageActions,
  ChatMessageBody,
  ChatMessageEditor,
  ChatMessageHeader,
  ChatTurnDivider,
} from '../ChatMessage';
import type { ChatMessageModel, ChatMessageStatus } from '../ChatMessage.types';

const message: ChatMessageModel = {
  id: 'message',
  role: 'assistant',
  status: 'completed',
  content: [{ id: 'answer', type: 'text', text: 'Here is the answer.' }],
};

const userMessage: ChatMessageModel = {
  id: 'question',
  role: 'user',
  status: 'completed',
  content: [{ id: 'question-text', type: 'text', text: 'Plan a weekend' }],
};

function EditExample({ onSubmit }: { onSubmit: (value: string) => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <ChatMessage
      message={userMessage}
      editor={
        editing ? (
          <ChatMessageEditor
            defaultValue="Plan a weekend"
            onCancel={() => setEditing(false)}
            onSubmit={(value) => {
              onSubmit(value);
              setEditing(false);
            }}
          />
        ) : undefined
      }
      footer={
        <ChatMessageActions
          actions={{ edit: { onClick: () => setEditing(true) } }}
        />
      }
    />
  );
}

function ActionExample({
  status = 'completed',
  readOnly = false,
}: {
  status?: ChatMessageStatus;
  readOnly?: boolean;
}) {
  const [result, setResult] = useState('No action yet');
  return (
    <>
      <ChatMessage
        message={{
          ...message,
          status,
          readOnly,
        }}
        footer={
          <ChatMessageActions
            status={status}
            readOnly={readOnly}
            actions={{
              copy: { onClick: () => setResult('Copied') },
              edit: { onClick: () => setResult('Editing') },
              retry: { onClick: () => setResult('Retrying') },
            }}
          />
        }
      />
      <p role="status" aria-label="Action result">
        {result}
      </p>
    </>
  );
}

describe('ChatMessage', () => {
  it('preserves ordered mixed content and escapes plain text', () => {
    const untrustedText = '<img src=x onerror=alert(1) />';
    render(
      <ChatMessage
        message={{
          ...message,
          content: [
            { id: 'first', type: 'text', text: 'Before the tool' },
            { id: 'tool', type: 'custom', content: <p>Tool result</p> },
            { id: 'last', type: 'text', text: untrustedText },
          ],
        }}
      />
    );

    const article = screen.getByRole('article', { name: 'Assistant message' });
    expect(article).toHaveTextContent(
      `Before the toolTool result${untrustedText}`
    );
    expect(within(article).getByText(untrustedText)).toBeVisible();
    expect(within(article).queryByRole('img')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: 'Message actions' })
    ).not.toBeInTheDocument();
  });

  it('forwards the message element ref, labels it with a string name, and tags it with the message ID', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ChatMessage
        ref={ref}
        name="Research assistant"
        message={message}
        avatar={{ label: 'Research assistant' }}
      />
    );

    expect(screen.getByText('Research assistant')).toBeVisible();
    expect(ref.current).toBe(
      screen.getByRole('article', { name: 'Research assistant message' })
    );
    // ChatConversation finds messages to pin and anchor by this attribute.
    expect(ref.current).toHaveAttribute('data-chat-message-id', 'message');
  });

  it('hides the avatar from screen readers next to the name', () => {
    render(<ChatMessageHeader name="Tool" avatar={{ label: 'Tool' }} />);

    expect(
      screen.getByText('T').closest('[aria-hidden="true"]')
    ).not.toBeNull();
    expect(screen.getByText('Tool')).toBeVisible();
  });

  it('keeps the status line after streaming ends', () => {
    const { rerender } = render(
      <ChatMessageHeader status="streaming" data-testid="header" />
    );
    expect(screen.getByText('Responding')).toBeVisible();

    rerender(<ChatMessageHeader status="completed" data-testid="header" />);
    expect(screen.getByTestId('header')).toBeEmptyDOMElement();
  });

  it('keeps the status line but hides its label when another part shows progress', () => {
    render(
      <ChatMessageHeader
        status="streaming"
        showStatus={false}
        data-testid="header"
      />
    );
    expect(screen.queryByText('Responding')).not.toBeInTheDocument();
    expect(screen.getByTestId('header')).toBeEmptyDOMElement();
  });

  it('renders no header for a completed message without an avatar or name', () => {
    render(<ChatMessageHeader status="completed" data-testid="header" />);
    expect(screen.queryByTestId('header')).not.toBeInTheDocument();
  });

  it('supports host-owned copy, edit, and retry actions', async () => {
    const { user } = render(<ActionExample status="failed" />);

    expect(screen.getByText('Failed')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(
      screen.getByRole('status', { name: 'Action result' })
    ).toHaveTextContent('Copied');
    await user.click(screen.getByRole('button', { name: 'Edit message' }));
    expect(
      screen.getByRole('status', { name: 'Action result' })
    ).toHaveTextContent('Editing');
    await user.click(screen.getByRole('button', { name: 'Retry message' }));
    expect(
      screen.getByRole('status', { name: 'Action result' })
    ).toHaveTextContent('Retrying');
  });

  it('keeps the footer inert while streaming and restores it when complete', async () => {
    const { user, rerender } = render(<ActionExample status="streaming" />);

    const footer = screen.getByRole('group', {
      name: 'Message actions',
    }).parentElement;
    expect(footer).toHaveAttribute('inert');
    rerender(<ActionExample status="completed" />);
    expect(footer).not.toHaveAttribute('inert');
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(
      screen.getByRole('status', { name: 'Action result' })
    ).toHaveTextContent('Copied');
  });

  it.each<ChatMessageStatus>(['queued', 'submitting'])(
    'hides edit and retry while %s',
    async (status) => {
      const { user } = render(<ActionExample status={status} />);

      expect(
        screen.queryByRole('button', { name: 'Edit message' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Retry message' })
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Copy message' }));
      expect(
        screen.getByRole('status', { name: 'Action result' })
      ).toHaveTextContent('Copied');
    }
  );

  it('keeps read-only messages copyable while hiding edit and retry', async () => {
    const { user } = render(<ActionExample readOnly />);

    expect(screen.queryByText('Read-only')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit message' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry message' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(
      screen.getByRole('status', { name: 'Action result' })
    ).toHaveTextContent('Copied');
  });

  it('renders only the actions the host provides', () => {
    render(
      <ChatMessage
        message={message}
        footer={
          <ChatMessageActions actions={{ copy: { onClick: () => {} } }} />
        }
      />
    );
    expect(screen.getByRole('button', { name: 'Copy message' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Edit message' })
    ).not.toBeInTheDocument();
  });

  it('offers send now and cancel, not edit or retry, on a queued message', async () => {
    const onSendNow = vi.fn();
    const onCancel = vi.fn();
    const actions = {
      edit: { onClick: () => {} },
      retry: { onClick: () => {} },
      sendNow: { onClick: onSendNow },
      cancel: { onClick: onCancel },
    };
    const { user } = render(
      <ChatMessageActions status="queued" actions={actions} />
    );

    expect(
      screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'))
    ).toEqual(['Send now', 'Cancel queued message']);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await user.click(
      screen.getByRole('button', { name: 'Cancel queued message' })
    );
    expect(onSendNow).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('hides send now and cancel once a message leaves the queue', () => {
    const actions = {
      sendNow: { onClick: () => {} },
      cancel: { onClick: () => {} },
    };
    render(<ChatMessageActions status="completed" actions={actions} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('hides queued actions while read-only', () => {
    const actions = {
      edit: { onClick: () => {} },
      sendNow: { onClick: () => {} },
      cancel: { onClick: () => {} },
    };
    render(<ChatMessageActions status="queued" readOnly actions={actions} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders no action group when every action is unavailable', () => {
    render(
      <ChatMessageActions readOnly actions={{ edit: { onClick: () => {} } }} />
    );
    expect(
      screen.queryByRole('group', { name: 'Message actions' })
    ).not.toBeInTheDocument();
  });

  it('preserves a custom block while surrounding text streams', async () => {
    function Disclosure() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(!open)}>Tool details</Button>
          {open && <p>Found three files</p>}
        </>
      );
    }

    const { user, rerender } = render(
      <ChatMessageBody
        blocks={[
          { id: 'tool', type: 'custom', content: <Disclosure /> },
          { id: 'text', type: 'text', text: 'Here' },
        ]}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Tool details' }));
    rerender(
      <ChatMessageBody
        blocks={[
          { id: 'intro', type: 'text', text: 'Search results' },
          { id: 'tool', type: 'custom', content: <Disclosure /> },
          { id: 'text', type: 'text', text: 'Here is the answer' },
        ]}
      />
    );
    expect(screen.getByText('Found three files')).toBeVisible();
    expect(screen.getByText('Here is the answer')).toBeVisible();
  });

  it('fades in new paragraphs but not ones already settled at mount', () => {
    const paragraph = (text: string) =>
      screen.getByText(text).classList.contains('animate-in');
    const history: ChatMessageModel = {
      ...message,
      content: [{ id: 'history', type: 'text', text: 'From history' }],
    };
    const { rerender } = render(
      <ChatMessage animateParagraphs message={history} />
    );
    expect(paragraph('From history')).toBe(false);

    rerender(
      <ChatMessage
        animateParagraphs
        message={{
          ...history,
          status: 'streaming',
          content: [{ id: 'retry', type: 'text', text: 'Retried answer' }],
        }}
      />
    );
    expect(paragraph('Retried answer')).toBe(true);
  });

  it('controls the avatar and name separately, for user messages too', () => {
    const userMessage: ChatMessageModel = { ...message, role: 'user' };
    const { rerender } = render(
      <ChatMessage message={userMessage} avatar={{ label: 'Ada' }} />
    );
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.queryByText('Ada')).not.toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Ada message' })
    ).toBeInTheDocument();

    rerender(<ChatMessage message={userMessage} name="Ada" />);
    expect(screen.getByText('Ada')).toBeVisible();
    expect(screen.queryByText('A')).not.toBeInTheDocument();
  });

  it('end-aligns a host-supplied body in a user message', () => {
    const blocks = [{ id: 'q', type: 'text' as const, text: 'Short question' }];
    const { rerender } = render(
      <ChatMessage message={{ ...message, role: 'user' }}>
        <ChatMessageBody blocks={blocks} />
      </ChatMessage>
    );
    const body = () => screen.getByText('Short question').parentElement;
    expect(body()).toHaveClass('items-end');

    rerender(
      <ChatMessage message={message}>
        <ChatMessageBody blocks={blocks} />
      </ChatMessage>
    );
    expect(body()).not.toHaveClass('items-end');
  });

  it('labels a message with a rich name by its role', () => {
    render(
      <ChatMessage
        message={message}
        name={
          <>
            Research assistant <span>· gpt-5</span>
          </>
        }
      />
    );
    expect(
      screen.getByRole('article', { name: 'Assistant message' })
    ).toHaveTextContent('Research assistant · gpt-5');
  });

  it('renders an accessible turn boundary', () => {
    render(<ChatTurnDivider label="Yesterday" />);
    expect(screen.getByRole('separator', { name: 'Yesterday' })).toBeVisible();
  });
  describe('edit state', () => {
    it('swaps the body and footer for the editor', async () => {
      const { user } = render(<EditExample onSubmit={() => {}} />);
      await user.click(screen.getByRole('button', { name: 'Edit message' }));

      const field = screen.getByRole('textbox', { name: 'Edit message' });
      expect(field).toHaveFocus();
      expect(field).toHaveValue('Plan a weekend');
      expect(
        screen.queryByText('Plan a weekend', { selector: 'p' })
      ).toBeNull();
      expect(
        screen.queryByRole('group', { name: 'Message actions' })
      ).toBeNull();
    });

    it('sends the draft as typed on Enter and returns focus to Edit', async () => {
      const onSubmit = vi.fn();
      const { user } = render(<EditExample onSubmit={onSubmit} />);
      await user.click(screen.getByRole('button', { name: 'Edit message' }));
      await user.type(
        screen.getByRole('textbox', { name: 'Edit message' }),
        ' by the coast  {Enter}'
      );

      expect(onSubmit).toHaveBeenCalledWith('Plan a weekend by the coast  ');
      expect(
        screen.getByRole('button', { name: 'Edit message' })
      ).toHaveFocus();
    });

    it('keeps Shift+Enter as a new line', async () => {
      const onSubmit = vi.fn();
      const { user } = render(<EditExample onSubmit={onSubmit} />);
      await user.click(screen.getByRole('button', { name: 'Edit message' }));
      const field = screen.getByRole('textbox', { name: 'Edit message' });
      await user.type(field, '{Shift>}{Enter}{/Shift}soon');

      expect(onSubmit).not.toHaveBeenCalled();
      expect(field).toHaveValue('Plan a weekend\nsoon');
    });

    it('cancels on Escape without sending', async () => {
      const onSubmit = vi.fn();
      const { user } = render(<EditExample onSubmit={onSubmit} />);
      await user.click(screen.getByRole('button', { name: 'Edit message' }));
      await user.keyboard('{Escape}');

      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Edit message' })
      ).toHaveFocus();
    });

    it('disables Send while the draft is blank', async () => {
      const onSubmit = vi.fn();
      const { user } = render(<EditExample onSubmit={onSubmit} />);
      await user.click(screen.getByRole('button', { name: 'Edit message' }));
      await user.clear(screen.getByRole('textbox', { name: 'Edit message' }));

      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
      await user.keyboard('{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});
