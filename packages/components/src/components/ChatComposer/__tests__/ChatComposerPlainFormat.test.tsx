import { useState } from 'react';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { ChatComposer, ChatComposerInput } from '..';
import type { ChatComposerInputHandle, ChatComposerInputProps } from '..';
import { act, fireEvent, render, screen } from '../../../test-utils';

let input: ChatComposerInputHandle | null = null;

function PlainHarness({
  initialDraft = '',
  format = 'plain',
  onKeyDown,
  onKeyUp,
}: {
  initialDraft?: string;
  format?: ChatComposerInputProps['format'];
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [sent, setSent] = useState<string[]>([]);
  return (
    <>
      <ChatComposer
        submitDisabled={!draft}
        onSubmit={() => setSent((current) => [...current, draft])}
      >
        <ChatComposerInput
          ref={(handle) => {
            input = handle;
          }}
          format={format}
          value={draft}
          onChange={setDraft}
          {...(onKeyDown ? { onKeyDown } : {})}
          {...(onKeyUp ? { onKeyUp } : {})}
        />
      </ChatComposer>
      <output aria-label="Draft">{draft}</output>
      <output aria-label="Sent">{sent.join('|')}</output>
    </>
  );
}

const draft = () => screen.getByLabelText('Draft').textContent;

describe('ChatComposerInput plain format', () => {
  let originalRangeRect: PropertyDescriptor | undefined;

  beforeAll(() => {
    originalRangeRect = Object.getOwnPropertyDescriptor(
      Range.prototype,
      'getBoundingClientRect'
    );
    // jsdom lacks the range measurement ProseMirror uses to scroll after paste.
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
      configurable: true,
      value: () => new DOMRect(),
    });
  });

  afterAll(() => {
    if (originalRangeRect) {
      Object.defineProperty(
        Range.prototype,
        'getBoundingClientRect',
        originalRangeRect
      );
    } else {
      Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
    }
  });

  it('keeps Markdown syntax literal and sends lines as typed', async () => {
    const { user } = render(
      <PlainHarness initialDraft="**bold** [a](b) # not a heading" />
    );
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    expect(editor.querySelector('strong, a, h1')).toBeNull();
    expect(editor).toHaveTextContent('**bold** [a](b) # not a heading');

    act(() => input?.setSelection(31));
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    act(() => input?.replaceRange(32, 32, '- item'));
    expect(draft()).toBe('**bold** [a](b) # not a heading\n- item');

    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Sent').textContent).toBe(
      '**bold** [a](b) # not a heading\n- item'
    );
  });

  it('maps offsets across blank lines in controlled values', async () => {
    render(<PlainHarness initialDraft={'one\n\nthree'} />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.setSelection(10));
    expect(input?.getSelection()).toEqual({ start: 10, end: 10 });

    act(() => input?.replaceRange(5, 5, '2'));
    expect(draft()).toBe('one\n\n2three');
  });

  it('lets the host handle keys before sending', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        input?.replaceRange(0, Number.MAX_SAFE_INTEGER, 'Earlier message');
      }
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
      }
    });
    const { user } = render(<PlainHarness onKeyDown={onKeyDown} />);
    await screen.findByRole('textbox', { name: 'Message' });
    await user.tab();

    await user.keyboard('{ArrowUp}');
    expect(draft()).toBe('Earlier message');

    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(screen.getByLabelText('Sent').textContent).toBe('');

    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Sent').textContent).toBe('Earlier message');
  });

  it('skips host key handling during IME composition', async () => {
    const onKeyDown = vi.fn();
    render(<PlainHarness initialDraft="にほん" onKeyDown={onKeyDown} />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    fireEvent.keyDown(editor, { key: 'Enter', isComposing: true });

    expect(onKeyDown).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Sent').textContent).toBe('');
  });

  it('keeps Shift on the Enter that iOS replays after Shift+Enter', async () => {
    render(<PlainHarness initialDraft="one" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    act(() => input?.setSelection(3));

    fireEvent.keyDown(editor, { key: 'Enter', shiftKey: true });
    // ProseMirror's iOS replay: a plain Event with no modifiers.
    const replay = Object.assign(new Event('keydown', { bubbles: true }), {
      key: 'Enter',
      keyCode: 13,
    });
    act(() => {
      editor.dispatchEvent(replay);
    });

    expect(draft()).toBe('one\n\n');
    expect(screen.getByLabelText('Sent').textContent).toBe('');
  });

  it('lets the host cancel the Shift+Enter that iOS replays', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'Enter') event.preventDefault();
    });
    render(<PlainHarness initialDraft="one" onKeyDown={onKeyDown} />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    act(() => input?.setSelection(3));

    fireEvent.keyDown(editor, { key: 'Enter', shiftKey: true });
    const replay = Object.assign(new Event('keydown', { bubbles: true }), {
      key: 'Enter',
      keyCode: 13,
    });
    act(() => {
      editor.dispatchEvent(replay);
    });

    expect(draft()).toBe('one');
    expect(onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'Enter', shiftKey: true })
    );
  });

  it('reports Enter once when it leaves a code block', async () => {
    const onKeyDown = vi.fn();
    const { user } = render(
      <PlainHarness
        format="markdown"
        initialDraft={'```python\nprint(1)\n\n\n```'}
        onKeyDown={onKeyDown}
      />
    );
    const code = await screen.findByRole('textbox', {
      name: 'Python code block',
    });

    await user.click(code);
    await user.keyboard('{Control>}{End}{/Control}');
    onKeyDown.mockClear();
    await user.keyboard('{Enter}');

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(draft()).not.toContain('print(1)\n\n');
  });

  it('runs host key hooks inside Markdown code blocks', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'Enter') event.preventDefault();
    });
    const onKeyUp = vi.fn();
    const { user } = render(
      <PlainHarness
        format="markdown"
        initialDraft={'```python\nprint(1)\n```'}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
      />
    );
    const code = await screen.findByRole('textbox', {
      name: 'Python code block',
    });

    await user.click(code);
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(onKeyDown).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'Enter', ctrlKey: true })
    );
    expect(onKeyUp).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'Enter' })
    );
    expect(screen.getByLabelText('Sent').textContent).toBe('');
  });

  it('reads and replaces ranges by offsets into the value', async () => {
    render(<PlainHarness initialDraft={'hello world\nbye'} />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.setSelection(6, 11));
    expect(input?.getSelection()).toEqual({ start: 6, end: 11 });

    act(() => input?.replaceRange(6, 11, 'there\nfriend'));
    expect(draft()).toBe('hello there\nfriend\nbye');
    expect(input?.getSelection()).toEqual({ start: 18, end: 18 });
  });

  it('pastes text without formatting and keeps blank lines', async () => {
    render(<PlainHarness initialDraft="" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    fireEvent.paste(editor, {
      clipboardData: {
        files: [],
        types: ['text/plain', 'text/html'],
        getData: (type: string) =>
          type === 'text/plain' ? 'first\n\n**third**' : '<b>first</b>',
      },
    });

    expect(draft()).toBe('first\n\n**third**');
  });

  it('has no selection offsets in Markdown format', async () => {
    render(<PlainHarness format="markdown" initialDraft="hello" />);
    await screen.findByRole('textbox', { name: 'Message' });

    expect(input?.getSelection()).toBeNull();
  });
});
