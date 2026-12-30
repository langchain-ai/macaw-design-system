import { expect, it, vi } from 'vitest';

import { ChatComposerModelSelect } from '..';
import { render, screen, within } from '../../../test-utils';

const options = [
  { value: 'fast', label: 'Fast model' },
  { value: 'max', label: 'Max model', disabled: true },
];

it('keeps selection controlled when the parent selects and clears a model', async () => {
  const props = { options, onChange: vi.fn(), allowDeselect: true };
  const { user, rerender } = render(
    <ChatComposerModelSelect {...props} value={undefined} />
  );
  const trigger = screen.getByRole('combobox', { name: 'Model' });
  await user.click(trigger);
  await user.click(screen.getByRole('option', { name: 'Fast model' }));
  expect(props.onChange).toHaveBeenLastCalledWith('fast');
  expect(trigger).toHaveTextContent('Select a model');

  rerender(<ChatComposerModelSelect {...props} value="fast" />);
  expect(trigger).toHaveTextContent('Fast model');
  await user.click(trigger);
  await user.click(screen.getByRole('option', { name: 'Fast model' }));
  expect(props.onChange).toHaveBeenLastCalledWith(undefined);
  rerender(<ChatComposerModelSelect {...props} value={undefined} />);
  expect(trigger).toHaveTextContent('Select a model');
});

it.each(['max', 'missing'])(
  'starts on an enabled option when the selected value is %s',
  async (value) => {
    const onChange = vi.fn();
    const { user } = render(
      <ChatComposerModelSelect
        options={options}
        value={value}
        onChange={onChange}
      />
    );
    await user.tab();
    await user.keyboard('{Enter}{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('fast');
  }
);

it('filters literal search terms without losing the selected model mark', async () => {
  const onChange = vi.fn();
  const { user } = render(
    <ChatComposerModelSelect
      options={[
        {
          value: 'anthropic:sonnet',
          label: 'Sonnet 5.5',
          group: 'Anthropic',
          icon: <span data-testid="selected-model-mark" />,
        },
        {
          value: 'legacy',
          label: 'Legacy model',
          group: 'Fireworks AI',
          keywords: ['astr'],
        },
        { value: 'castro', label: 'Castro', group: 'OpenAI' },
        { value: 'gpt-6.2', label: 'GPT-6.2 Astra', group: 'OpenAI' },
      ]}
      value="anthropic:sonnet"
      onChange={onChange}
      searchThreshold={0}
    />
  );
  const trigger = screen.getByRole('combobox', { name: 'Model' });
  await user.click(trigger);
  const search = screen.getByPlaceholderText('Search models…');
  await user.type(search, 'astr');
  expect(screen.getAllByRole('option')).toEqual([
    screen.getByRole('option', { name: 'GPT-6.2 Astra' }),
    screen.getByRole('option', { name: 'Castro' }),
    screen.getByRole('option', { name: 'Legacy model' }),
  ]);
  expect(trigger).toHaveTextContent('Sonnet 5.5');
  expect(within(trigger).getByTestId('selected-model-mark')).toBeVisible();

  await user.type(search, '  OPENAI');
  expect(screen.queryByRole('option', { name: 'Legacy model' })).toBeNull();
  await user.clear(search);
  expect(
    screen.getAllByRole('option').map((option) => option.textContent)
  ).toEqual(['Sonnet 5.5', 'Legacy model', 'Castro', 'GPT-6.2 Astra']);
  await user.type(search, 'astr');
  await user.keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('gpt-6.2');
});

it('keeps host-filtered search focused through empty and loading results', async () => {
  const props = {
    onChange: vi.fn(),
    disableFilter: true,
    onSearchChange: vi.fn(),
  };
  const { user, rerender } = render(
    <ChatComposerModelSelect {...props} options={options} />
  );
  const trigger = screen.getByRole('combobox', { name: 'Model' });
  await user.click(trigger);
  const search = screen.getByPlaceholderText('Search models…');
  await user.type(search, 'missing');
  rerender(<ChatComposerModelSelect {...props} options={[]} loading />);
  expect(search).toHaveFocus();
  expect(search).toHaveValue('missing');
  rerender(<ChatComposerModelSelect {...props} options={[]} />);
  expect(screen.getByText('No results found.')).toBeVisible();
  await user.clear(search);
  expect(props.onSearchChange).toHaveBeenLastCalledWith('');
});
