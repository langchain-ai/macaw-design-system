import { useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ErrorReporterContext } from '../../../contexts/ErrorReporterContext';
import { act, fireEvent, render, screen } from '../../../test-utils';
import { ChatComposer } from '../ChatComposer';
import {
  ChatComposerInput,
  type ChatComposerInputHandle,
} from '../ChatComposerInput';

vi.mock('../ChatComposerRichInput', () => ({
  ChatComposerRichInput: () => {
    throw new Error('editor failed');
  },
}));

let input: ChatComposerInputHandle | null = null;

function FallbackHarness({
  reportError = () => {},
  disabled = false,
  readOnly = false,
  format,
  onKeyDown,
}: {
  reportError?: () => void;
  disabled?: boolean;
  readOnly?: boolean;
  format?: 'markdown' | 'plain';
  onKeyDown?: (event: KeyboardEvent) => void;
}) {
  const [draft, setDraft] = useState('**Bold** draft');
  const [result, setResult] = useState('Not submitted');
  return (
    <ErrorReporterContext.Provider value={reportError}>
      <ChatComposer disabled={disabled} onSubmit={() => setResult(draft)}>
        <ChatComposerInput
          ref={(handle) => {
            input = handle;
          }}
          value={draft}
          onChange={setDraft}
          readOnly={readOnly}
          {...(format ? { format } : {})}
          {...(onKeyDown ? { onKeyDown } : {})}
        />
      </ChatComposer>
      <output aria-label="Draft">{draft}</output>
      <output aria-label="Submission result">{result}</output>
    </ErrorReporterContext.Provider>
  );
}

describe('ChatComposerInput fallback', () => {
  beforeEach(() => {
    // React logs caught render errors in development.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the draft in a plain textarea and reports the editor error', async () => {
    const reportError = vi.fn();
    const { user } = render(<FallbackHarness reportError={reportError} />);
    const textarea = await screen.findByRole('textbox', { name: 'Message' });

    expect(textarea).toHaveValue('**Bold** draft');
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'editor failed' }),
      expect.anything(),
      expect.anything()
    );

    await user.type(textarea, '!');
    expect(screen.getByLabelText('Draft')).toHaveTextContent('**Bold** draft!');
  });

  it('sends with Enter, adds lines with Shift+Enter, and ignores IME confirmation', async () => {
    const { user } = render(<FallbackHarness />);
    const textarea = await screen.findByRole('textbox', { name: 'Message' });
    await user.click(textarea);

    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(textarea).toHaveValue('**Bold** draft\n');
    fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true });
    expect(screen.getByLabelText('Submission result')).toHaveTextContent(
      'Not submitted'
    );

    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Submission result')).toHaveTextContent(
      '**Bold** draft'
    );
  });

  it('keeps disabled and read-only behavior', async () => {
    const { rerender } = render(<FallbackHarness disabled />);
    expect(
      await screen.findByRole('textbox', { name: 'Message' })
    ).toBeDisabled();

    rerender(<FallbackHarness readOnly />);
    const textarea = screen.getByRole('textbox', { name: 'Message' });
    expect(textarea).toHaveAttribute('readonly');
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(screen.getByLabelText('Submission result')).toHaveTextContent(
      'Not submitted'
    );
  });

  it('supports focusing the input through its ref', async () => {
    render(<FallbackHarness />);
    const textarea = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.focus());
    expect(textarea).toHaveFocus();
  });

  it('keeps the plain-format selection API and host keys in the textarea', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => {
      if (event.key === 'Enter') event.preventDefault();
    });
    const { user } = render(
      <FallbackHarness format="plain" onKeyDown={onKeyDown} />
    );
    const textarea = await screen.findByRole('textbox', { name: 'Message' });

    act(() => input?.setSelection(2, 6));
    expect(input?.getSelection()).toEqual({ start: 2, end: 6 });
    expect(textarea).toHaveFocus();

    act(() => input?.replaceRange(2, 6, 'Plain'));
    expect(screen.getByLabelText('Draft')).toHaveTextContent('**Plain** draft');

    await user.keyboard('{Enter}');
    expect(onKeyDown).toHaveBeenCalled();
    expect(screen.getByLabelText('Submission result')).toHaveTextContent(
      'Not submitted'
    );
  });
});
