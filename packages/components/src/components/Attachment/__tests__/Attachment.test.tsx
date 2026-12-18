import { createRef, Fragment, useState } from 'react';

import { describe, expect, it, vi } from 'vitest';

import { Attachment, AttachmentList } from '..';
import { fireEvent, render, screen, within } from '../../../test-utils';
import { Button } from '../../Button';

function AttachmentDemo({
  variant = 'file',
  disabled = false,
}: {
  variant?: 'file' | 'thumbnail';
  disabled?: boolean;
}) {
  const [action, setAction] = useState('No action');
  const [previewCount, setPreviewCount] = useState(0);
  return (
    <>
      <Attachment
        name="report.pdf"
        variant={variant}
        disabled={disabled}
        metadata="PDF · 7 MB"
        onOpen={() => {
          setAction('Preview opened');
          setPreviewCount((count) => count + 1);
        }}
        onRemove={() => setAction('Removed')}
        actions={
          <Button type="button" onClick={() => setAction('Downloaded')}>
            Download
          </Button>
        }
      />
      <output aria-label="Last action">{action}</output>
      <output aria-label="Previews opened">{previewCount}</output>
    </>
  );
}

function StatefulAttachment({ name }: { name: string }) {
  const [previewCount, setPreviewCount] = useState(0);
  return (
    <Attachment
      name={name}
      metadata={`${previewCount} previews`}
      onOpen={() => setPreviewCount((count) => count + 1)}
    />
  );
}

describe('Attachment', () => {
  it('exposes the attachment and list elements to consumers', () => {
    const attachmentRef = createRef<HTMLDivElement>();
    const listRef = createRef<HTMLUListElement>();
    render(
      <AttachmentList ref={listRef}>
        <Attachment ref={attachmentRef} name="report.pdf" />
      </AttachmentList>
    );
    expect(attachmentRef.current).toBe(
      screen.getByRole('group', { name: 'report.pdf' })
    );
    expect(listRef.current).toBe(
      screen.getByRole('list', { name: 'Attachments' })
    );
  });

  it.each<{ variant: 'file' | 'thumbnail' }>([
    { variant: 'file' },
    { variant: 'thumbnail' },
  ])(
    'opens the $variant card surface while isolating actions',
    async ({ variant }) => {
      const { user } = render(<AttachmentDemo variant={variant} />);
      const previewCount = screen.getByLabelText('Previews opened');

      // The open button stretches over the card's padding with CSS, which
      // jsdom cannot hit-test, so click the button itself.
      await user.click(screen.getByRole('button', { name: 'View report.pdf' }));
      expect(previewCount).toHaveTextContent('1');

      await user.keyboard('{Enter}');
      expect(previewCount).toHaveTextContent('2');

      await user.keyboard(' ');
      expect(previewCount).toHaveTextContent('3');

      await user.click(
        screen.getByRole('group', { name: 'Actions for report.pdf' })
      );
      expect(previewCount).toHaveTextContent('3');

      await user.click(screen.getByRole('button', { name: 'Download' }));
      expect(screen.getByLabelText('Last action')).toHaveTextContent(
        'Downloaded'
      );
      expect(previewCount).toHaveTextContent('3');

      await user.click(
        screen.getByRole('button', { name: 'Remove report.pdf' })
      );
      expect(screen.getByLabelText('Last action')).toHaveTextContent('Removed');
      expect(previewCount).toHaveTextContent('3');
    }
  );

  it('works without composer context and keeps actions independent from opening', async () => {
    const { user } = render(<AttachmentDemo />);
    expect(screen.getByText('PDF · 7 MB')).toBeVisible();

    await user.tab();
    expect(
      screen.getByRole('button', { name: 'View report.pdf' })
    ).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Last action')).toHaveTextContent(
      'Preview opened'
    );

    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(screen.getByLabelText('Last action')).toHaveTextContent(
      'Downloaded'
    );

    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
    expect(screen.getByLabelText('Last action')).toHaveTextContent('Removed');
  });

  it.each(['file', 'thumbnail'] satisfies Array<'file' | 'thumbnail'>)(
    'disables %s opening, removal, and custom actions until re-enabled',
    async (variant) => {
      const { user, rerender } = render(
        <AttachmentDemo variant={variant} disabled />
      );
      const card = screen.getByRole('group', { name: 'report.pdf' });
      const open = screen.getByRole('button', { name: 'View report.pdf' });
      const remove = screen.getByRole('button', { name: 'Remove report.pdf' });
      const download = screen.getByRole('button', { name: 'Download' });

      expect(card).toHaveAttribute('aria-disabled', 'true');
      for (const button of [open, remove, download]) {
        expect(button).toBeDisabled();
        await user.click(button);
      }
      await user.click(card);
      await user.tab();
      expect(open).not.toHaveFocus();
      expect(remove).not.toHaveFocus();
      expect(download).not.toHaveFocus();
      expect(screen.getByLabelText('Last action')).toHaveTextContent(
        'No action'
      );
      expect(screen.getByLabelText('Previews opened')).toHaveTextContent('0');

      rerender(<AttachmentDemo variant={variant} />);
      expect(card).not.toHaveAttribute('aria-disabled');
      await user.click(open);
      expect(screen.getByLabelText('Previews opened')).toHaveTextContent('1');
      await user.click(download);
      expect(screen.getByLabelText('Last action')).toHaveTextContent(
        'Downloaded'
      );
      await user.click(remove);
      expect(screen.getByLabelText('Last action')).toHaveTextContent('Removed');
    }
  );

  it('renders inert files without introducing an open action', () => {
    render(<Attachment name="notes.txt" metadata="TXT" />);
    expect(screen.getByText('notes.txt')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('expands an image attachment and returns focus when the preview closes', async () => {
    const { user } = render(
      <Attachment
        name="diagram.png"
        variant="thumbnail"
        preview={<img src="/diagram-thumb.png" alt="" />}
        imageSrc="/diagram.png"
      />
    );
    const open = screen.getByRole('button', { name: 'View diagram.png' });

    // A bare click event leaves focus where it was, as Safari does.
    fireEvent.click(open);
    const dialog = screen.getByRole('dialog', { name: 'diagram.png' });
    expect(within(dialog).getByAltText('diagram.png')).toHaveAttribute(
      'src',
      '/diagram.png'
    );

    await user.click(
      within(dialog).getByRole('button', { name: 'Close preview' })
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(open).toHaveFocus();
  });

  it('prefers onOpen over the image preview and waits for the image to be ready', async () => {
    const onOpen = vi.fn();
    const { user, rerender } = render(
      <Attachment name="diagram.png" imageSrc="/diagram.png" onOpen={onOpen} />
    );

    await user.click(screen.getByRole('button', { name: 'View diagram.png' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <Attachment
        name="diagram.png"
        imageSrc="/diagram.png"
        status="uploading"
      />
    );
    expect(
      screen.queryByRole('button', { name: 'View diagram.png' })
    ).not.toBeInTheDocument();
  });

  it('announces loading, uploading and failure statuses', () => {
    const { rerender } = render(
      <Attachment name="report.pdf" status="loading" />
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'report.pdf: Loading attachment…'
    );

    rerender(<Attachment name="report.pdf" status="uploading" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'report.pdf: Uploading…'
    );

    rerender(<Attachment name="report.pdf" status="error" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'report.pdf: Upload failed.'
    );
  });

  it('renders attachments as individual list items and hides the list when empty', () => {
    const { rerender } = render(
      <AttachmentList>
        <Attachment name="notes.txt" />
        <Attachment name="report.pdf" />
      </AttachmentList>
    );
    const list = screen.getByRole('list', { name: 'Attachments' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);

    rerender(<AttachmentList />);
    expect(
      screen.queryByRole('list', { name: 'Attachments' })
    ).not.toBeInTheDocument();
  });

  it('renders each attachment in nested fragments and arrays as a separate list item', () => {
    render(
      <AttachmentList>
        <>
          <Attachment name="a.txt" />
          <>
            {false}
            {[<Attachment key="b" name="b.txt" />]}
          </>
        </>
        <Attachment name="c.txt" />
      </AttachmentList>
    );

    const items = within(
      screen.getByRole('list', { name: 'Attachments' })
    ).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    items.forEach((item, index) => {
      expect(within(item).getAllByRole('group')).toHaveLength(1);
      expect(
        within(item).getByRole('group', {
          name: ['a.txt', 'b.txt', 'c.txt'][index],
        })
      ).toBeVisible();
    });
  });

  it('omits the list for fragments containing only empty children', () => {
    render(
      <AttachmentList>
        <>
          {null}
          <>
            {false}
            {[]}
          </>
        </>
      </AttachmentList>
    );

    expect(
      screen.queryByRole('list', { name: 'Attachments' })
    ).not.toBeInTheDocument();
  });

  it('preserves attachment state when keyed fragments and their children reorder', async () => {
    function GroupedAttachments({ reversed = false }) {
      const groups = reversed ? ['second', 'first'] : ['first', 'second'];
      const files = reversed ? ['b', 'a'] : ['a', 'b'];
      return (
        <AttachmentList>
          {groups.map((group) => (
            <Fragment key={group}>
              {files.map((file) => (
                <StatefulAttachment key={file} name={`${group}-${file}.txt`} />
              ))}
            </Fragment>
          ))}
        </AttachmentList>
      );
    }

    const { user, rerender } = render(<GroupedAttachments />);
    await user.click(screen.getByRole('button', { name: 'View first-a.txt' }));
    rerender(<GroupedAttachments reversed />);

    expect(
      within(screen.getByRole('group', { name: 'first-a.txt' })).getByText(
        '1 previews'
      )
    ).toBeVisible();
    expect(
      within(screen.getByRole('group', { name: 'second-a.txt' })).getByText(
        '0 previews'
      )
    ).toBeVisible();
  });
});
