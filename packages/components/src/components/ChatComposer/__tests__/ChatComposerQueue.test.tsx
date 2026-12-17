import { useState } from 'react';

import { ChatComposerQueue } from '..';
import type { ChatComposerQueueItem } from '..';
import { fireEvent, render, screen, within } from '../../../test-utils';

const items: ChatComposerQueueItem[] = [
  { id: 'a', text: 'Then compare retrievers.' },
  { id: 'b', text: 'Keep it under 200 words.' },
  { id: 'c', text: 'Cite the papers inline.' },
];

function StatefulQueue() {
  const [queued, setQueued] = useState(items);
  const remove = (id: string) =>
    setQueued((current) => current.filter((item) => item.id !== id));
  return (
    <ChatComposerQueue
      items={queued}
      onSendNow={remove}
      onCancel={remove}
      onMove={(id, toIndex) =>
        setQueued((current) => {
          const next = current.filter((item) => item.id !== id);
          next.splice(
            toIndex,
            0,
            current.find((item) => item.id === id) as ChatComposerQueueItem
          );
          return next;
        })
      }
    />
  );
}

const rowTexts = () =>
  screen.getAllByRole('listitem').map((row) => row.textContent);

describe('ChatComposerQueue', () => {
  it('renders nothing for an empty queue', () => {
    const { container } = render(<ChatComposerQueue items={[]} />, {
      withProviders: false,
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('lists queued messages without controls it has no handler for', () => {
    render(<ChatComposerQueue items={items} />);

    const queue = screen.getByRole('region', { name: 'Queued messages' });
    expect(within(queue).getByText('3')).toBeVisible();
    expect(rowTexts()).toEqual(items.map((item) => item.text));
    expect(
      within(within(queue).getByRole('list')).queryByRole('button')
    ).toBeNull();
  });

  it('collapses to the count and the next message', async () => {
    const { user } = render(<ChatComposerQueue items={items} />);
    const toggle = screen.getByRole('button', { name: 'Queued messages: 3' });

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAccessibleDescription('Then compare retrievers.');
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('sends or cancels a message by id', async () => {
    const onSendNow = vi.fn();
    const onCancel = vi.fn();
    const { user } = render(
      <ChatComposerQueue
        items={items}
        onSendNow={onSendNow}
        onCancel={onCancel}
      />
    );

    await user.click(screen.getAllByRole('button', { name: 'Send now' })[1]);
    await user.click(screen.getAllByRole('button', { name: 'Cancel' })[2]);
    expect(onSendNow).toHaveBeenCalledWith('b');
    expect(onCancel).toHaveBeenCalledWith('c');
  });

  it('names each control by its message', () => {
    render(<ChatComposerQueue items={items} onCancel={vi.fn()} />);

    expect(
      screen.getAllByRole('button', { name: 'Cancel' })[0]
    ).toHaveAccessibleDescription('Then compare retrievers.');
  });

  it('keeps focus in the queue after a message leaves it', async () => {
    const { user } = render(<StatefulQueue />);

    await user.click(screen.getAllByRole('button', { name: 'Cancel' })[1]);
    expect(rowTexts()).not.toContain('Keep it under 200 words.');
    expect(screen.getAllByRole('button', { name: 'Cancel' })[1]).toHaveFocus();

    await user.click(screen.getAllByRole('button', { name: 'Send now' })[1]);
    expect(
      screen.getAllByRole('button', { name: 'Send now' })[0]
    ).toHaveFocus();
  });

  it('leaves focus alone once the queue empties and refills', async () => {
    const { user, rerender } = render(
      <>
        <input aria-label="Message" />
        <ChatComposerQueue items={items.slice(0, 1)} onCancel={vi.fn()} />
      </>
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    rerender(
      <>
        <input aria-label="Message" />
        <ChatComposerQueue items={[]} onCancel={vi.fn()} />
      </>
    );
    await user.click(screen.getByRole('textbox', { name: 'Message' }));
    rerender(
      <>
        <input aria-label="Message" />
        <ChatComposerQueue items={items.slice(1, 2)} onCancel={vi.fn()} />
      </>
    );
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus();
  });

  it('moves a message with the arrow keys and announces where it went', async () => {
    const { user } = render(<StatefulQueue />);

    screen.getAllByRole('button', { name: 'Reorder' })[0].focus();
    await user.keyboard('{ArrowDown}');
    expect(rowTexts()).toEqual([
      'Keep it under 200 words.',
      'Then compare retrievers.',
      'Cite the papers inline.',
    ]);
    expect(screen.getByText('Moved to position 2 of 3')).toBeInTheDocument();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(rowTexts()[2]).toBe('Then compare retrievers.');

    await user.keyboard('{ArrowUp}');
    expect(rowTexts()[1]).toBe('Then compare retrievers.');
  });

  it('drops a dragged message where the pointer is', () => {
    const onMove = vi.fn();
    render(<ChatComposerQueue items={items} onMove={onMove} />);
    const rows = screen.getAllByRole('listitem');
    const dataTransfer = {
      setData: vi.fn(),
      setDragImage: vi.fn(),
      effectAllowed: '',
      dropEffect: '',
    };

    fireEvent.dragStart(screen.getAllByRole('button', { name: 'Reorder' })[0], {
      dataTransfer,
    });
    // Below the middle of the last row.
    fireEvent.dragOver(rows[2], { dataTransfer, clientY: 1 });
    fireEvent.drop(rows[2], { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('a', 2);
  });

  it('offers no reordering for a single message', () => {
    render(<ChatComposerQueue items={items.slice(0, 1)} onMove={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Reorder' })).toBeNull();
  });
});
