import { createRef, type ComponentProps } from 'react';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Chip, type ChipProps } from '../Chip';

const StartIcon = (props: ComponentProps<'svg'>) => (
  <svg {...props} role="img" aria-label="Start" />
);
const EndIcon = (props: ComponentProps<'svg'>) => (
  <svg {...props} role="img" aria-label="End" />
);

const renderChip = (props: Partial<ChipProps> = {}) =>
  render(
    <Chip title="Environment" {...props}>
      {props.children ?? 'Production'}
    </Chip>
  );

const getChip = () => screen.getByTitle('Environment');
const getIcons = () =>
  within(getChip()).queryAllByRole('img', { hidden: true });

describe('Chip', () => {
  it('renders its label', () => {
    renderChip({ children: 'Connection failed' });

    expect(getChip()).toHaveTextContent('Connection failed');
  });

  it('forwards the ref to the root', () => {
    const ref = createRef<HTMLSpanElement>();
    renderChip({ ref });

    expect(ref.current).toBe(getChip());
  });

  it('passes native and ARIA attributes and handlers to the root', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderChip({ id: 'env', lang: 'en', 'aria-describedby': 'hint', onClick });

    const chip = getChip();
    expect(chip).toHaveAttribute('id', 'env');
    expect(chip).toHaveAttribute('lang', 'en');
    expect(chip).toHaveAttribute('aria-describedby', 'hint');

    await user.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders rich inline content', () => {
    renderChip({
      children: (
        <>
          مشروع <strong>Macaw</strong>
        </>
      ),
    });

    expect(within(getChip()).getByText('Macaw').tagName).toBe('STRONG');
    expect(getChip()).toHaveTextContent('مشروع Macaw');
  });

  it.each([
    { name: 'no icons', props: {}, expected: [] },
    {
      name: 'a start icon',
      props: { startIcon: StartIcon },
      expected: ['Start'],
    },
    { name: 'an end icon', props: { endIcon: EndIcon }, expected: ['End'] },
    {
      name: 'both icons in order',
      props: { startIcon: StartIcon, endIcon: EndIcon },
      expected: ['Start', 'End'],
    },
  ])('renders $name', ({ props, expected }) => {
    renderChip(props);

    expect(getIcons().map((icon) => icon.getAttribute('aria-label'))).toEqual(
      expected
    );
  });

  it('hides icons from assistive tech', () => {
    renderChip({ startIcon: StartIcon, endIcon: EndIcon });

    expect(getIcons()).toHaveLength(2);
    expect(within(getChip()).queryByRole('img')).not.toBeInTheDocument();
  });

  it('applies slot overrides to the matching elements', () => {
    renderChip({
      startIcon: StartIcon,
      classes: {
        root: 'custom-root',
        label: 'custom-label',
        icon: 'custom-icon',
      },
    });

    expect(getChip()).toHaveClass('custom-root');
    expect(within(getChip()).getByText('Production')).toHaveClass(
      'custom-label'
    );
    expect(getIcons()[0]).toHaveClass('custom-icon');
  });

  it('accepts slot overrides through classes only', () => {
    // @ts-expect-error className is replaced by classes.root
    renderChip({ className: 'custom-root' });
    // @ts-expect-error only root, label, and icon slots exist
    renderChip({ classes: { badge: 'custom-badge' } });
    // @ts-expect-error tailwind-variants' internal base slot is not public
    renderChip({ classes: { base: 'custom-base' } });
  });

  it('is not a tab stop', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Chip>Failed</Chip>
        <button type="button">Retry</button>
      </>
    );

    await user.tab();
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
  });
});
