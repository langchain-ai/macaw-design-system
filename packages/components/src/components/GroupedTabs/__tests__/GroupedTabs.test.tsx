import { useState } from 'react';

import { describe, expect, it, vi } from 'vitest';

import { render, screen } from '../../../test-utils';
import { GroupedTabs } from '../GroupedTabs';

describe('GroupedTabs', () => {
  it('forwards data attributes to the group, not to each option', () => {
    render(
      <GroupedTabs
        value="table"
        onChange={() => {}}
        options={[
          { value: 'table', display: 'Table' },
          { value: 'chart', display: 'Chart' },
        ]}
        data-testid="view-mode"
      />
    );

    const group = screen.getByTestId('view-mode');
    expect(group).toContainElement(
      screen.getByRole('button', { name: 'Table' })
    );
    expect(group).toContainElement(
      screen.getByRole('button', { name: 'Chart' })
    );
  });

  it('announces the selected view and preserves keyboard activation', async () => {
    function ViewSwitcher() {
      const [value, setValue] = useState('table');
      return (
        <GroupedTabs
          value={value}
          onChange={setValue}
          options={[
            { value: 'table', display: 'Table' },
            { value: 'chart', display: 'Chart' },
          ]}
        />
      );
    }
    const { user } = render(<ViewSwitcher />);

    expect(
      screen.getByRole('button', { name: 'Table', pressed: true })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Chart', pressed: false })
    ).toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Table' })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');

    expect(
      screen.getByRole('button', { name: 'Chart', pressed: true })
    ).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Table', pressed: false })
    ).toBeInTheDocument();

    await user.tab({ shift: true });
    await user.keyboard(' ');

    expect(
      screen.getByRole('button', { name: 'Table', pressed: true })
    ).toHaveFocus();
  });

  it('keeps disabled options unavailable to pointer and keyboard selection', async () => {
    const onChange = vi.fn();
    const { user } = render(
      <GroupedTabs
        value="table"
        onChange={onChange}
        options={[
          { value: 'table', display: 'Table' },
          { value: 'chart', display: 'Chart', disabled: true },
          { value: 'json', display: 'JSON' },
        ]}
      />
    );
    const disabledOption = screen.getByRole('button', {
      name: 'Chart',
      pressed: false,
    });
    expect(disabledOption).toBeDisabled();
    await user.click(disabledOption);
    expect(onChange).not.toHaveBeenCalled();

    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'JSON' })).toHaveFocus();
  });

  it('keeps the active indicator aligned under ancestor scale transforms', () => {
    const { rerender } = render(
      <GroupedTabs
        size="sm"
        className="w-full"
        value="table"
        onChange={() => {}}
        options={[
          { value: 'table', display: 'Table' },
          { value: 'chart', display: 'Chart' },
        ]}
        data-testid="scaled-tabs"
      />
    );

    const group = screen.getByTestId('scaled-tabs');
    const activeButton = screen.getByRole('button', { name: 'Table' });

    Object.defineProperties(group, {
      clientWidth: { value: 646, configurable: true },
      clientHeight: { value: 30, configurable: true },
      clientLeft: { value: 1, configurable: true },
      clientTop: { value: 1, configurable: true },
      offsetWidth: { value: 648, configurable: true },
      offsetHeight: { value: 32, configurable: true },
    });
    Object.defineProperties(activeButton, {
      offsetParent: { value: group, configurable: true },
      offsetLeft: { value: 2, configurable: true },
      offsetTop: { value: 2, configurable: true },
      offsetWidth: { value: 86, configurable: true },
      offsetHeight: { value: 26, configurable: true },
    });
    vi.spyOn(group, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100, 50, 648 * 0.98, 32)
    );
    vi.spyOn(activeButton, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(100 + 3 * 0.98, 53, 86 * 0.98, 26)
    );

    rerender(
      <GroupedTabs
        size="md"
        className="w-full"
        value="table"
        onChange={() => {}}
        options={[
          { value: 'table', display: 'Table' },
          { value: 'chart', display: 'Chart' },
        ]}
        data-testid="scaled-tabs"
      />
    );

    const indicator = group.querySelector<HTMLDivElement>(
      '[aria-hidden="true"]'
    );
    expect(indicator?.style.clipPath).toBe(
      'inset(2px 558px 2px 2px round 4px)'
    );

    Object.defineProperty(activeButton, 'offsetParent', {
      value: null,
      configurable: true,
    });
    rerender(
      <GroupedTabs
        size="sm"
        className="w-full"
        value="table"
        onChange={() => {}}
        options={[
          { value: 'table', display: 'Table' },
          { value: 'chart', display: 'Chart' },
        ]}
        data-testid="scaled-tabs"
      />
    );
    expect(indicator?.style.clipPath).toBe(
      'inset(2px 558px 2px 2px round 2px)'
    );
  });
});
