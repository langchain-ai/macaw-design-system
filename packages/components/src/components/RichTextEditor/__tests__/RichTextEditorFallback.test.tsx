import { useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ErrorReporterContext } from '../../../contexts/ErrorReporterContext';
import { render, screen } from '../../../test-utils';
import type { RichTextEditorKeyDownHandler } from '../index';
import { RichTextEditor } from '../RichTextEditor';

vi.mock('../RichTextEditorContent', () => ({
  RichTextEditorContent: () => {
    throw new Error('editor failed');
  },
}));

describe('RichTextEditor fallback', () => {
  beforeEach(() => {
    // React logs caught render errors in development.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the value in a labelled textarea and reports the editor error', async () => {
    const reportError = vi.fn();
    const onKeyDown = vi.fn<RichTextEditorKeyDownHandler>(
      (event) => event.key === 'Enter'
    );

    function FallbackHarness() {
      const [value, setValue] = useState('**Bold** text');
      return (
        <ErrorReporterContext.Provider value={reportError}>
          <RichTextEditor
            label="Description"
            hintText="Markdown is supported."
            value={value}
            onChange={setValue}
            onKeyDown={onKeyDown}
          />
          <output aria-label="Value">{value}</output>
        </ErrorReporterContext.Provider>
      );
    }

    const { user } = render(<FallbackHarness />);
    const textarea = await screen.findByRole('textbox', {
      name: 'Description',
    });

    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveValue('**Bold** text');
    expect(textarea).toHaveAccessibleDescription('Markdown is supported.');
    expect(reportError).toHaveBeenCalled();

    await user.type(textarea, '!{Enter}');
    expect(screen.getByLabelText('Value')).toHaveTextContent(
      /^\*\*Bold\*\* text!$/
    );
    expect(onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'Enter' }),
      { multiline: false }
    );
  });
});
