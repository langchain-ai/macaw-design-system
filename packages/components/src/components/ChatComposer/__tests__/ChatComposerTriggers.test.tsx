import { useState } from 'react';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { ChatComposer, ChatComposerInput } from '..';
import type {
  ChatComposerInputHandle,
  ChatComposerInputSuggestion,
  ChatComposerInputTokenRule,
  ChatComposerInputTrigger,
} from '..';
import { act, fireEvent, render, screen } from '../../../test-utils';

const FILES = ['readme.md', 'review.ts', 'index.ts'];
const FILE_TOKEN: ChatComposerInputTokenRule = {
  kind: 'file',
  match: /@[\w.]+\.(md|ts)/,
  render: ({ source }) => <span>{source.slice(1)}</span>,
};
const TOKENS = [FILE_TOKEN];
const TRIGGERS = ['@', '/'];

let input: ChatComposerInputHandle | null = null;

function TriggerHarness({
  onSubmit = () => {},
  onTriggerChange = () => {},
  onSelect = (suggestion) => `@${suggestion.value} `,
  emptyText,
}: {
  onSubmit?: () => void;
  onTriggerChange?: (trigger: ChatComposerInputTrigger | null) => void;
  onSelect?: (
    suggestion: ChatComposerInputSuggestion,
    trigger: ChatComposerInputTrigger
  ) => string | void;
  emptyText?: string;
}) {
  const [draft, setDraft] = useState('');
  const [trigger, setTrigger] = useState<ChatComposerInputTrigger | null>(null);
  const suggestions: ChatComposerInputSuggestion[] =
    trigger?.char === '@'
      ? FILES.filter((file) => file.startsWith(trigger.query)).map((file) => ({
          value: file,
        }))
      : [];
  return (
    <>
      <ChatComposer onSubmit={onSubmit}>
        <ChatComposerInput
          ref={(handle) => {
            input = handle;
          }}
          format="plain"
          tokenRules={TOKENS}
          triggers={TRIGGERS}
          onTriggerChange={(next) => {
            setTrigger(next);
            onTriggerChange(next);
          }}
          suggestions={suggestions}
          suggestionsLabel="Files"
          {...(emptyText !== undefined
            ? { suggestionsEmptyText: emptyText }
            : {})}
          onSuggestionSelect={onSelect}
          value={draft}
          onChange={setDraft}
        />
      </ChatComposer>
      <output aria-label="Draft">{draft}</output>
    </>
  );
}

const draft = () => screen.getByLabelText('Draft').textContent;
const options = () =>
  screen.queryAllByRole('option').map((option) => option.textContent);

describe('ChatComposerInput triggers', () => {
  let originalRangeRect: PropertyDescriptor | undefined;

  beforeAll(() => {
    originalRangeRect = Object.getOwnPropertyDescriptor(
      Range.prototype,
      'getBoundingClientRect'
    );
    // jsdom lacks the range measurement ProseMirror uses to scroll.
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

  it('reports the trigger word at the caret', async () => {
    const onTriggerChange = vi.fn();
    render(<TriggerHarness onTriggerChange={onTriggerChange} />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, 'see @re'));
    expect(onTriggerChange).toHaveBeenLastCalledWith({
      char: '@',
      query: 're',
      start: 4,
      end: 7,
    });

    act(() => input?.replaceRange(7, 7, ' '));
    expect(onTriggerChange).toHaveBeenLastCalledWith(null);

    act(() => input?.replaceRange(8, 8, 'a@b'));
    expect(onTriggerChange).toHaveBeenLastCalledWith(null);
  });

  it('moves through suggestions and picks one before the composer submits', async () => {
    const onSubmit = vi.fn();
    const { user } = render(<TriggerHarness onSubmit={onSubmit} />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@re'));
    expect(await screen.findByRole('listbox', { name: 'Files' })).toBeVisible();
    expect(options()).toEqual(['readme.md', 'review.ts']);
    expect(editor).toHaveAttribute(
      'aria-controls',
      screen.getByRole('listbox').id
    );
    expect(editor.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'readme.md' }).id
    );

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'review.ts' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(editor.getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: 'review.ts' }).id
    );

    await user.keyboard('{Enter}');
    expect(draft()).toBe('@review.ts ');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('picks a suggestion on click', async () => {
    const { user } = render(<TriggerHarness />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, 'open @in'));
    await user.click(await screen.findByRole('option', { name: 'index.ts' }));

    expect(draft()).toBe('open @index.ts ');
  });

  it('replaces the whole trigger word when the caret is inside it', async () => {
    const onTriggerChange = vi.fn();
    const { user } = render(
      <TriggerHarness onTriggerChange={onTriggerChange} />
    );
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, 'open @inx now'));
    act(() => input?.setSelection(8));
    expect(onTriggerChange).toHaveBeenLastCalledWith({
      char: '@',
      query: 'in',
      start: 5,
      end: 9,
    });
    await user.click(await screen.findByRole('option', { name: 'index.ts' }));

    expect(draft()).toBe('open @index.ts  now');
  });

  it('keeps punctuation after the trigger word', async () => {
    const { user } = render(<TriggerHarness />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, 'Compare @in, then'));
    act(() => input?.setSelection(11));
    await user.click(await screen.findByRole('option', { name: 'index.ts' }));

    expect(draft()).toBe('Compare @index.ts , then');
  });

  it('leaves the draft alone when the pick returns no text', async () => {
    const onSelect = vi.fn();
    const { user } = render(<TriggerHarness onSelect={onSelect} />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, 'open @in'));
    await user.click(await screen.findByRole('option', { name: 'index.ts' }));

    expect(onSelect).toHaveBeenCalledWith(
      { value: 'index.ts' },
      expect.objectContaining({ char: '@', query: 'in', start: 5, end: 8 })
    );
    expect(draft()).toBe('open @in');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes on Escape until the trigger word ends', async () => {
    const onSubmit = vi.fn();
    const { user } = render(<TriggerHarness onSubmit={onSubmit} />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@r'));
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    act(() => input?.replaceRange(2, 2, 'e'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);

    act(() => input?.replaceRange(3, 3, ' @r'));
    expect(await screen.findByRole('listbox')).toBeVisible();
  });

  it('stays closed with no suggestions unless empty text is set', async () => {
    const { unmount } = render(<TriggerHarness />);
    await screen.findByRole('textbox', { name: 'Message' });
    act(() => input?.replaceRange(0, 0, '/x'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    unmount();

    render(<TriggerHarness emptyText="No matches" />);
    await screen.findByRole('textbox', { name: 'Message' });
    act(() => input?.replaceRange(0, 0, '/x'));
    expect(await screen.findByText('No matches')).toBeVisible();
  });

  it('ignores a trigger that runs into a chip', async () => {
    const onTriggerChange = vi.fn();
    render(<TriggerHarness onTriggerChange={onTriggerChange} />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    await act(async () => input?.replaceRange(0, 0, '@readme.md'));
    await screen.findByText('readme.md', { selector: 'span' });
    expect(editor.querySelector('[data-token-kind]')).not.toBeNull();
    expect(onTriggerChange).not.toHaveBeenCalled();
  });

  it('leaves menu keys to the IME while composing', async () => {
    const onSubmit = vi.fn();
    render(<TriggerHarness onSubmit={onSubmit} />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@re'));
    await screen.findByRole('listbox');
    fireEvent.keyDown(editor, { key: 'Enter', isComposing: true });

    expect(draft()).not.toContain('readme.md');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('leaves Shift+Tab for moving focus', async () => {
    const { user } = render(<TriggerHarness />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@re'));
    await screen.findByRole('listbox');
    await user.keyboard('{Shift>}{Tab}{/Shift}');

    expect(draft()).toBe('@re');
  });

  it('does not send on Enter while the menu has nothing to pick', async () => {
    const onSubmit = vi.fn();
    const { user } = render(
      <TriggerHarness onSubmit={onSubmit} emptyText="No matches" />
    );
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '/x'));
    await screen.findByText('No matches');
    await user.keyboard('{Enter}');

    expect(onSubmit).not.toHaveBeenCalled();
    expect(draft()).toBe('/x');
  });

  it('starts each new trigger at the first suggestion', async () => {
    const { user } = render(<TriggerHarness />);
    await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@re'));
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}');
    act(() => input?.replaceRange(0, 3, ''));
    act(() => input?.replaceRange(0, 0, '@re'));

    expect(
      await screen.findByRole('option', { name: 'readme.md' })
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('leaves Escape to the IME while composing', async () => {
    render(<TriggerHarness />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(0, 0, '@re'));
    await screen.findByRole('listbox');
    const notCanceled = fireEvent.keyDown(editor, {
      key: 'Escape',
      isComposing: true,
    });

    expect(notCanceled).toBe(true);
    expect(screen.getByRole('listbox')).toBeVisible();
  });
});
