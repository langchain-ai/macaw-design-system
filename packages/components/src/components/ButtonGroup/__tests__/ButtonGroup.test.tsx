import { useState } from 'react';

import { describe, expect, it } from 'vitest';

import { XIcon } from '@phosphor-icons/react/dist/ssr/X';

import { render, screen, waitFor } from '../../../test-utils';
import { Button } from '../../Button';
import { IconButton } from '../../IconButton';
import { ButtonGroup } from '../ButtonGroup';

function ClearableGroup() {
  const [selected, setSelected] = useState(true);
  return (
    <ButtonGroup>
      <Button>{selected ? 'Saved view' : 'Views'}</Button>
      {selected && (
        <IconButton
          icon={XIcon}
          label="Close view"
          onClick={() => setSelected(false)}
        />
      )}
    </ButtonGroup>
  );
}

describe('ButtonGroup', () => {
  it('moves focus to the previous control when the focused one is removed', async () => {
    const { user } = render(<ClearableGroup />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close view' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Views' })).toHaveFocus()
    );
  });

  it('leaves focus alone when it already left the group', async () => {
    function Removable() {
      const [shown, setShown] = useState(true);
      return (
        <>
          <ButtonGroup>
            <Button>First</Button>
            {shown && <Button>Second</Button>}
          </ButtonGroup>
          <Button onClick={() => setShown(false)}>Remove</Button>
        </>
      );
    }
    const { user } = render(<Removable />);
    await user.click(screen.getByRole('button', { name: 'Second' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveFocus();
  });
});
