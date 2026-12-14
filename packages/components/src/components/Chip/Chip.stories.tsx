import { ArrowSquareOutIcon } from '@phosphor-icons/react/dist/ssr/ArrowSquareOut';
import { InfoIcon } from '@phosphor-icons/react/dist/ssr/Info';
import { StarIcon } from '@phosphor-icons/react/dist/ssr/Star';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { mergeSlots } from '../../utils/merge-slots';
import { Text } from '../Text';
import { Chip, chipStyles, type ChipSize, type ChipVariant } from './Chip';

const meta = {
  title: 'Components/Display/Chip',
  component: Chip,
  parameters: { layout: 'centered' },
  tags: ['autodocs', 'chip', 'tag', 'label', 'badge', 'status'],
  argTypes: {
    startIcon: { control: false },
    endIcon: { control: false },
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

const sizes = Object.keys(chipStyles.variants.size) as ChipSize[];
const variants = Object.keys(chipStyles.variants.variant) as ChipVariant[];

export const Example: Story = {
  args: { children: 'Production', size: 'sm', variant: 'neutral' },
};

/** Every size by every variant. */
export const Sampler: Story = {
  args: { children: 'Enabled' },
  argTypes: { size: { control: false }, variant: { control: false } },
  render: (args) => (
    <div className="max-w-full overflow-x-auto">
      <table className="border-separate border-spacing-2">
        <caption className="sr-only">Chip sizes by variant</caption>
        <thead>
          <tr>
            <th scope="col" className="text-start">
              <Text as="span" variant="xs" weight="medium" color="secondary">
                Size
              </Text>
            </th>
            {variants.map((variant) => (
              <th key={variant} scope="col" className="text-start">
                <Text
                  as="span"
                  variant="xs"
                  weight="medium"
                  color="secondary"
                  className="capitalize"
                >
                  {variant}
                </Text>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes.map((size) => (
            <tr key={size}>
              <th scope="row" className="text-start">
                <Text as="span" variant="xs" weight="medium" color="secondary">
                  {size}
                </Text>
              </th>
              {variants.map((variant) => (
                <td key={variant}>
                  <Chip {...args} size={size} variant={variant} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
};

/** Icons scale with `size`. Review proportions and optical alignment. */
export const SizesWithIcons: Story = {
  args: {
    children: 'Featured',
    variant: 'brand',
    startIcon: StarIcon,
    endIcon: InfoIcon,
  },
  argTypes: { size: { control: false } },
  render: (args) => (
    <div className="flex items-center gap-space-2">
      {sizes.map((size) => (
        <Chip key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

/** Labels truncate at the inline end of their own reading direction. Pair with Tooltip when the full text matters. */
export const Truncation: Story = {
  args: { variant: 'subtle', size: 'md', startIcon: StarIcon },
  render: (args) => (
    <div className="flex w-48 flex-col items-start gap-space-2 border border-dashed border-subtle p-space-2">
      <Chip {...args}>A long environment name that does not fit</Chip>
      <Chip {...args}>
        تم الاتصال بالمشروع بنجاح ويمكنك الآن عرض جميع النتائج
      </Chip>
    </div>
  ),
};

/** Icons follow the reading direction. */
export const RTL: Story = {
  args: {
    children: 'تم الاتصال بالمشروع بنجاح',
    variant: 'brand',
    size: 'md',
    startIcon: StarIcon,
    endIcon: InfoIcon,
  },
  render: (args) => (
    <div dir="rtl" lang="ar">
      <Chip {...args} />
    </div>
  ),
};

/** `chipStyles` gives a custom element the Chip look. Interactive elements add their own focus ring. */
export const CustomWithChipStyles: Story = {
  args: { size: 'sm', variant: 'brand' },
  argTypes: {
    startIcon: { table: { disable: true } },
    endIcon: { table: { disable: true } },
  },
  render: ({ size, variant }) => {
    const slot = mergeSlots(chipStyles({ size, variant }), {
      root: 'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-focus',
    });

    return (
      <a href="#release-notes" className={slot('root')}>
        <span dir="auto" className={slot('label')}>
          Release notes
        </span>
        <ArrowSquareOutIcon
          weight="regular"
          aria-hidden
          className={slot('icon')}
        />
      </a>
    );
  },
};
