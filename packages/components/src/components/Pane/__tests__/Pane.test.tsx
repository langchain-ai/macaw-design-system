import { useState } from 'react';

import { describe, expect, it } from 'vitest';

import { render, screen, waitFor } from '../../../test-utils';
import { Button } from '../../Button';
import { Pane } from '../Pane';

describe('Pane', () => {
  it('forwards data attributes to the dialog element', () => {
    render(
      <Pane
        open
        onClose={() => {}}
        title="Pane title"
        data-analytics-id="example-pane"
      >
        Pane body
      </Pane>
    );

    expect(screen.getByRole('dialog', { name: 'Pane title' })).toHaveAttribute(
      'data-analytics-id',
      'example-pane'
    );
  });
});

function ButtonOpenedPane() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open details</Button>
      <Pane open={open} onClose={() => setOpen(false)} title="Details">
        Pane body
      </Pane>
    </>
  );
}

it('returns focus to the button that opened it', async () => {
  const { user } = render(<ButtonOpenedPane />);
  await user.click(screen.getByRole('button', { name: 'Open details' }));
  await screen.findByRole('dialog', { name: 'Details' });
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Open details' })).toHaveFocus()
  );
});
