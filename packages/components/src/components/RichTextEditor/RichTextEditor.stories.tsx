import { useState } from 'react';

import { expect, within } from 'storybook/test';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Text } from '../Text';
import { RichTextEditor } from './RichTextEditor';
import type { RichTextEditorProps } from './types';

const SAMPLE =
  'Summarize the **failing runs** for this dataset:\n\n- Group them by *error type*\n- Link to the [run details](https://example.com/runs)\n\nUse `trace_id` when you cite a run.';

const meta = {
  title: 'Components/Inputs/RichTextEditor',
  component: RichTextEditor,
  tags: [
    'autodocs',
    'editor',
    'rich-text',
    'markdown',
    'formatting',
    'wysiwyg',
    'multiline',
    'form',
    'field',
    'links',
    'code',
  ],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Markdown editor for descriptions, notes, comments, and messages. Import from `@langchain/macaw-components/RichTextEditor`.',
          'Control it with Markdown `value`/`onChange`, and show saved content with `MarkdownDisplay`. Typing Markdown formats as you go: `**bold**`, `*italic*`, `` `code` ``, `- ` or `1. ` lists, ``` code blocks, and `[text](url)` links. Ctrl/⌘+B, I, and E toggle bold, italic, and code; pasting a URL over selected text links it.',
          'Selecting text opens a formatting menu; Alt+F10 moves focus into it, arrow keys move between its controls, and Escape returns to the text. Set `formattingMenu={false}` to hide it.',
          'Use `variant="plain"` inside another surface. `onKeyDown` runs before the editor handles a key, with `multiline` true in lists, quotes, and code blocks; return true to consume it, for example to save with ⌘/Ctrl+Enter.',
          'The editor loads lazily and falls back to a plain textarea if it fails. Requires `TooltipProvider`.',
        ].join('\n\n'),
      },
    },
  },
  args: { value: '', onChange: () => {} },
} satisfies Meta<typeof RichTextEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: Partial<RichTextEditorProps>) {
  const [value, setValue] = useState(props.value ?? '');
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-space-3">
      <RichTextEditor {...props} value={value} onChange={setValue} />
    </div>
  );
}

export const Default: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="pt-space-8">
      <Demo
        label="Description"
        hintText="Markdown is supported. Select text to format it."
        placeholder="Describe this dataset…"
        value={SAMPLE}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The editor loads lazily, which can take a moment under load.
    const input = await canvas.findByRole(
      'textbox',
      { name: 'Description' },
      { timeout: 5000 }
    );
    input.focus();
    const text = within(input).getByText(/^Summarize the/).firstChild;
    if (!text) throw new Error('Expected the description text');
    getSelection()?.setBaseAndExtent(text, 0, text, 'Summarize'.length);
    // The menu renders in a portal outside the story canvas.
    const page = within(canvasElement.ownerDocument.body);
    const toolbar = await page.findByRole(
      'toolbar',
      { name: 'Formatting' },
      { timeout: 5000 }
    );
    await expect(
      within(toolbar).getByRole('button', { name: 'Bold' })
    ).toHaveAttribute('aria-pressed', 'false');
  },
};

export const Empty: Story = {
  tags: ['a11y-test'],
  render: () => (
    <Demo
      label="Notes"
      placeholder="Add notes for reviewers…"
      minHeight={120}
    />
  ),
};

export const States: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-space-6">
      <Demo
        label="Error"
        required
        isError
        hintText="Add a description before saving."
      />
      <Demo label="Read-only" readOnly value={SAMPLE} />
      <Demo label="Disabled" disabled value={SAMPLE} />
    </div>
  ),
};

export const Plain: Story = {
  tags: ['a11y-test'],
  render: () => (
    <div className="mx-auto w-full max-w-xl rounded-lg border border-subtle bg-elevated p-space-2">
      <Demo
        variant="plain"
        aria-label="Comment"
        placeholder="Write a comment…"
        minHeight={40}
      />
    </div>
  ),
};

function SaveShortcutDemo() {
  const [value, setValue] = useState('Press ⌘/Ctrl+Enter to save.');
  const [saved, setSaved] = useState('');
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-space-3">
      <RichTextEditor
        label="Comment"
        value={value}
        onChange={setValue}
        formattingMenu={false}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) {
            return false;
          }
          setSaved(value);
          return true;
        }}
      />
      <Text variant="xs" color="secondary" role="status">
        {saved ? 'Saved.' : ''}
      </Text>
    </div>
  );
}

export const SaveShortcut: Story = {
  render: () => <SaveShortcutDemo />,
};
