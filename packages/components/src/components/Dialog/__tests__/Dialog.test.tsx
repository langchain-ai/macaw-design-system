import { useState } from 'react';

import { describe, expect, it } from 'vitest';

import { Dialog, DialogContent, ModalProvider } from '..';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '../../../test-utils';
import { Button } from '../../Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../DropdownMenu';
import { Input } from '../../Input';
import { Pane } from '../../Pane';

describe('DialogContent', () => {
  it('renders its built-in title as the dialog heading', () => {
    render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent title="Dialog title" description="Dialog description">
          Dialog body
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole('dialog', { name: 'Dialog title' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Dialog title' })).toBeVisible();
  });

  it('forwards data attributes to the dialog element', () => {
    render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent title="Dialog title" data-analytics-id="example-dialog">
          Dialog body
        </DialogContent>
      </Dialog>
    );

    expect(
      screen.getByRole('dialog', { name: 'Dialog title' })
    ).toHaveAttribute('data-analytics-id', 'example-dialog');
  });
});

function NestedEditor() {
  const [editorOpen, setEditorOpen] = useState(false);
  const [name, setName] = useState('Draft');
  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent title="Preferences" description="Application preferences">
        <Button onClick={() => setEditorOpen(true)}>Edit profile</Button>
        <Pane
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          title="Profile"
          description="Edit your profile"
          requireConfirmationOnClose
        >
          <Input label="Name" value={name} onChange={setName} />
        </Pane>
      </DialogContent>
    </Dialog>
  );
}

it('reuses the second layer for a pane confirmation and restores its draft', async () => {
  const { user } = render(<NestedEditor />, { wrapper: ModalProvider });
  await user.click(screen.getByRole('button', { name: 'Edit profile' }));
  await user.type(screen.getByRole('textbox', { name: 'Name' }), ' changes');
  await user.click(
    within(screen.getByRole('dialog', { name: 'Profile' })).getByRole(
      'button',
      { name: 'Close' }
    )
  );
  expect(
    await screen.findByRole('dialog', { name: 'Unsaved Changes' })
  ).toBeVisible();
  expect(
    screen.queryByRole('dialog', { name: 'Profile' })
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
    'Draft changes'
  );
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Exit' }));
  expect(
    screen.queryByRole('dialog', { name: 'Profile' })
  ).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Preferences' })).toBeVisible();
});

it('stacks a pane confirmation above its content without ModalProvider', async () => {
  const { user } = render(<NestedEditor />);
  await user.click(screen.getByRole('button', { name: 'Edit profile' }));
  const pane = screen.getByRole('dialog', { name: 'Profile' });
  await user.click(within(pane).getByRole('button', { name: 'Close' }));
  const confirmation = await screen.findByRole('dialog', {
    name: 'Unsaved Changes',
  });
  const backdrop = confirmation.previousElementSibling as HTMLElement;
  expect(Number(backdrop.style.zIndex)).toBeGreaterThan(
    Number(pane.style.zIndex)
  );
  expect(Number(confirmation.style.zIndex)).toBeGreaterThan(
    Number(backdrop.style.zIndex)
  );
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('dialog', { name: 'Profile' })).toBeVisible();
});

function ButtonOpenedDialog({
  onCloseAutoFocus,
}: {
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open settings</Button>
      <Button>Elsewhere</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Settings" onCloseAutoFocus={onCloseAutoFocus}>
          Settings body
        </DialogContent>
      </Dialog>
    </>
  );
}

describe('Dialog focus return', () => {
  it('returns focus to the button that opened it', async () => {
    const { user } = render(<ButtonOpenedDialog />);
    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Open settings' })
      ).toHaveFocus()
    );
  });

  it('returns focus to a clicked opener that did not take focus', async () => {
    const { user } = render(<ButtonOpenedDialog />);
    const opener = screen.getByRole('button', { name: 'Open settings' });
    // Safari does not focus a button on click.
    fireEvent.click(opener);
    await screen.findByRole('dialog', { name: 'Settings' });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('lets onCloseAutoFocus choose another target', async () => {
    const { user } = render(
      <ButtonOpenedDialog
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          screen.getByRole('button', { name: 'Elsewhere' }).focus();
        }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus()
    );
  });

  it('returns focus to the menu trigger when opened from a menu item', async () => {
    function MenuOpenedDialog() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setOpen(true)}>
                Rename
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent title="Rename">Rename body</DialogContent>
          </Dialog>
        </>
      );
    }

    const { user } = render(<MenuOpenedDialog />);
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));
    await screen.findByRole('dialog', { name: 'Rename' });
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus()
    );
  });
});
