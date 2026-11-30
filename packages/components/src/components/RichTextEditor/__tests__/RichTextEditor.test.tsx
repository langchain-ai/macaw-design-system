import { useState } from 'react';

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { act, render, screen } from '../../../test-utils';
import type {
  RichTextEditorHandle,
  RichTextEditorKeyDownHandler,
  RichTextEditorProps,
} from '../index';
import { RichTextEditor } from '../RichTextEditor';

let handle: RichTextEditorHandle | null = null;

// The editor's focus command waits a frame before focusing.
async function focusEnd() {
  await act(async () => {
    handle?.focus('end');
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

function Harness({
  initialValue = '',
  ...props
}: Partial<RichTextEditorProps> & { initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <RichTextEditor
        label="Description"
        {...props}
        ref={(next) => {
          handle = next;
        }}
        value={value}
        onChange={setValue}
      />
      <output aria-label="Value">{value}</output>
    </>
  );
}

describe('RichTextEditor', () => {
  const rangeMethods = ['getBoundingClientRect', 'getClientRects'] as const;
  const originals = rangeMethods.map((name) =>
    Object.getOwnPropertyDescriptor(Range.prototype, name)
  );

  beforeAll(async () => {
    // Load the lazy editor before the first test waits for it.
    await import('../RichTextEditorContent');
    // jsdom lacks the range measurements ProseMirror uses to scroll.
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
      configurable: true,
      value: () => new DOMRect(),
    });
    Object.defineProperty(Range.prototype, 'getClientRects', {
      configurable: true,
      value: () => [],
    });
  });

  afterAll(() => {
    rangeMethods.forEach((name, index) => {
      const descriptor = originals[index];
      if (descriptor) Object.defineProperty(Range.prototype, name, descriptor);
      else Reflect.deleteProperty(Range.prototype, name);
    });
  });

  afterEach(() => {
    handle = null;
    vi.restoreAllMocks();
  });

  it('labels and describes the editor as a form field', async () => {
    render(
      <Harness
        hintText="Markdown is supported."
        isError
        required
        aria-describedby="external"
      />
    );

    const input = await screen.findByRole('textbox', { name: 'Description' });
    const hint = screen.getByText('Markdown is supported.');
    expect(input).toHaveAttribute('aria-multiline', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual([
      hint.id,
      'external',
    ]);
  });

  it('tells the key handler whether Enter would continue a block', async () => {
    const calls: boolean[] = [];
    const onKeyDown: RichTextEditorKeyDownHandler = (event, { multiline }) => {
      if (event.key !== 'Enter') return false;
      calls.push(multiline);
      return !multiline;
    };
    const { user } = render(
      <Harness initialValue="- item" onKeyDown={onKeyDown} />
    );
    const input = await screen.findByRole('textbox', { name: 'Description' });

    await focusEnd();
    expect(input).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(calls).toEqual([true]);
    // Not consumed, so the list continues with a new item.
    expect(input.querySelectorAll('li')).toHaveLength(2);
  });

  it('lets the key handler consume Enter in plain text', async () => {
    const onKeyDown = vi.fn<RichTextEditorKeyDownHandler>(
      (event, { multiline }) => event.key === 'Enter' && !multiline
    );
    const { user } = render(
      <Harness initialValue="Hello" onKeyDown={onKeyDown} />
    );
    const input = await screen.findByRole('textbox', { name: 'Description' });

    await focusEnd();
    expect(input).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onKeyDown).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'Enter' }),
      { multiline: false }
    );
    expect(input.querySelectorAll('p')).toHaveLength(1);
    expect(screen.getByLabelText('Value')).toHaveTextContent(/^Hello$/);
  });

  it('does not take focus while disabled or read-only', async () => {
    const { rerender } = render(<Harness disabled />);
    const input = await screen.findByRole('textbox', { name: 'Description' });
    expect(input).toHaveAttribute('aria-disabled', 'true');
    expect(handle?.focus()).toBe(false);

    rerender(<Harness readOnly />);
    expect(input).toHaveAttribute('aria-readonly', 'true');
    expect(handle?.focus()).toBe(false);
  });
});
