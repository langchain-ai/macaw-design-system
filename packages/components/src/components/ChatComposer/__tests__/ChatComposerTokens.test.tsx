import { useLayoutEffect, useState } from 'react';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { ChatComposer, ChatComposerInput } from '..';
import type { ChatComposerInputHandle, ChatComposerInputTokenRule } from '..';
import { act, render, screen, within } from '../../../test-utils';
import { tokenizePlainText } from '../ChatComposerToken';

const FILE: ChatComposerInputTokenRule = {
  kind: 'file',
  match: /\[([^\]]+)\]\(([^)]+)\)/,
  render: ({ match }) => <span title={match[2]}>{match[1]}</span>,
};
const SKILL: ChatComposerInputTokenRule = {
  kind: 'skill',
  match: /\$[\w-]+/,
  render: ({ source }) => <span>{source.slice(1)} skill</span>,
};
const RULES = [FILE, SKILL];

let input: ChatComposerInputHandle | null = null;

function TokenHarness({
  initialDraft,
  tokenRules = RULES,
  onDraftChange,
}: {
  initialDraft: string;
  tokenRules?: readonly ChatComposerInputTokenRule[];
  onDraftChange?: (draft: string) => void;
}) {
  const [draft, setDraft] = useState(initialDraft);
  return (
    <>
      <ChatComposer>
        <ChatComposerInput
          ref={(handle) => {
            input = handle;
          }}
          format="plain"
          tokenRules={tokenRules}
          value={draft}
          onChange={(next) => {
            onDraftChange?.(next);
            setDraft(next);
          }}
        />
      </ChatComposer>
      <output aria-label="Draft">{draft}</output>
    </>
  );
}

const draft = () => screen.getByLabelText('Draft').textContent;
const chips = (editor: HTMLElement) =>
  Array.from(editor.querySelectorAll('[data-token-kind]'));

describe('tokenizePlainText', () => {
  it('takes the earliest match across rules and keeps the text between', () => {
    expect(
      tokenizePlainText('use $deploy on [a](b.ts) now', RULES).map((segment) =>
        segment.type === 'text' ? segment.text : `<${segment.source}>`
      )
    ).toEqual(['use ', '<$deploy>', ' on ', '<[a](b.ts)>', ' now']);
  });
});

describe('ChatComposerInput tokenRules', () => {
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

  it('shows matches as chips and keeps their source in the value', async () => {
    render(<TokenHarness initialDraft="see [a.ts](src/a.ts) and $deploy" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    await within(editor).findByTitle('src/a.ts');
    expect(chips(editor).map((chip) => chip.textContent)).toEqual([
      'a.ts',
      'deploy skill',
    ]);

    act(() => input?.replaceRange(32, 32, '!'));
    expect(draft()).toBe('see [a.ts](src/a.ts) and $deploy!');
  });

  it('counts a chip as the length of its source in offsets', async () => {
    render(<TokenHarness initialDraft="see [a.ts](src/a.ts) end" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    await within(editor).findByTitle('src/a.ts');

    act(() => input?.setSelection(20));
    expect(input?.getSelection()).toEqual({ start: 20, end: 20 });

    await act(async () => input?.replaceRange(4, 20, 'x'));
    expect(draft()).toBe('see x end');
  });

  it('turns inserted token text into a chip', async () => {
    render(<TokenHarness initialDraft="run " />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.replaceRange(4, 4, '$review '));

    expect(draft()).toBe('run $review ');
    expect(await within(editor).findByText('review skill')).toBeVisible();
    expect(input?.getSelection()).toEqual({ start: 12, end: 12 });
  });

  it('deletes a chip as one unit', async () => {
    const { user } = render(<TokenHarness initialDraft="a $deploy b" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    await within(editor).findByText('deploy skill');

    act(() => input?.setSelection(9));
    await user.keyboard('{Backspace}');
    expect(draft()).toBe('a  b');

    act(() => input?.replaceRange(2, 2, '$ship'));
    act(() => input?.setSelection(2));
    await user.keyboard('{Delete}');
    expect(draft()).toBe('a  b');
  });

  it('re-scans the draft when the rules change', async () => {
    const onDraftChange = vi.fn();
    const { rerender } = render(
      <TokenHarness
        initialDraft="try $deploy"
        tokenRules={[FILE]}
        onDraftChange={onDraftChange}
      />
    );
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    expect(chips(editor)).toHaveLength(0);

    await act(async () => {
      rerender(
        <TokenHarness
          initialDraft="try $deploy"
          tokenRules={RULES}
          onDraftChange={onDraftChange}
        />
      );
    });

    expect(await within(editor).findByText('deploy skill')).toBeVisible();
    expect(draft()).toBe('try $deploy');
    expect(onDraftChange).not.toHaveBeenCalled();
  });

  it('re-renders chips when only the renderer changes', async () => {
    const relabel: ChatComposerInputTokenRule = {
      ...SKILL,
      render: ({ source }) => <span>run {source.slice(1)}</span>,
    };
    const { rerender } = render(<TokenHarness initialDraft="try $deploy" />);
    const editor = await screen.findByRole('textbox', { name: 'Message' });
    await within(editor).findByText('deploy skill');

    await act(async () => {
      rerender(
        <TokenHarness initialDraft="try $deploy" tokenRules={[relabel]} />
      );
    });

    expect(await within(editor).findByText('run deploy')).toBeVisible();
  });

  it('applies a new value before ref calls in the same commit', async () => {
    function RestoreHarness() {
      const [draft, setDraft] = useState('');
      const [restored, setRestored] = useState(false);
      useLayoutEffect(() => {
        if (restored) input?.replaceRange(draft.length, draft.length, '!');
      }, [restored]);
      return (
        <>
          <ChatComposer>
            <ChatComposerInput
              ref={(handle) => {
                input = handle;
              }}
              format="plain"
              tokenRules={RULES}
              value={draft}
              onChange={setDraft}
            />
          </ChatComposer>
          <button
            type="button"
            onClick={() => {
              setDraft('saved $deploy');
              setRestored(true);
            }}
          >
            Restore
          </button>
          <output aria-label="Draft">{draft}</output>
        </>
      );
    }
    const { user } = render(<RestoreHarness />);
    await screen.findByRole('textbox', { name: 'Message' });

    await user.click(screen.getByRole('button', { name: 'Restore' }));

    expect(draft()).toBe('saved $deploy!');
  });

  it('shows a chip whose rule only matches in context', async () => {
    const contextual: ChatComposerInputTokenRule = {
      kind: 'skill',
      match: /(?<=use )\$[\w-]+/,
      render: ({ match }) => <span>{match[0].slice(1)} skill</span>,
    };
    render(
      <TokenHarness initialDraft="use $deploy" tokenRules={[contextual]} />
    );
    const editor = await screen.findByRole('textbox', { name: 'Message' });

    expect(await within(editor).findByText('deploy skill')).toBeVisible();
  });
});
