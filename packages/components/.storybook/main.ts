import { fileURLToPath } from 'node:url';

import svgr from 'vite-plugin-svgr';

import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/docs/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  storySorts: [
    {
      method: 'alphabetical',
      order: [
        'Welcome to Macaw Design System',
        'Foundations',
        'Components',
        [
          'Overview',
          'Buttons',
          ['Button', 'IconButton', 'ButtonGroup', 'Link', '*'],
          'Inputs',
          [
            'Input',
            'Textarea',
            'Checkbox',
            'RadioButton',
            'RadioGroup',
            'RadioCard',
            'Switch',
            'Slider',
            'Select',
            'TagInput',
            'Typeahead',
            '*',
          ],
          'Popovers',
          [
            'Tooltip',
            'HoverCard',
            'Popover',
            'DropdownMenu',
            'ContextMenu',
            'CommandMenu',
            '*',
          ],
          'Navigation',
          ['Tabs', 'GroupedTabs', '*'],
          'Layout',
          ['Divider', 'Dialog', 'Pane', 'SplitViewPane', '*'],
          'Display',
          ['Avatar', 'Badge', 'Icon', 'Logo', 'Kbd', 'CodeLite', 'Code', '*'],
          'Status',
          [
            'Banner',
            'Toast',
            'Spinner',
            'Skeleton',
            'LinearProgress',
            'ProgressBar',
            'CircularProgress',
            'EmptyState',
            'ErrorMessage',
            'ErrorState',
            '*',
          ],
          'Charts',
          [
            'Overview',
            'Colors',
            'BarChart',
            'LineChart',
            'DonutChart',
            'SparkLineChart',
            'MetricChart',
            'ChartCard',
            'ChartLegend',
            'ChartTooltip',
            '*',
          ],
          '*',
        ],
        '*',
      ],
    },
  ],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  typescript: {
    check: false,
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      docgenMode: 'legacy',
      tsconfigPath: fileURLToPath(
        new URL('../../../tsconfig.json', import.meta.url)
      ),
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      propFilter: (prop) =>
        prop.parent ? !/node_modules/.test(prop.parent.fileName) : true,
    },
  },
  viteFinal: async (config) => {
    config.plugins = [...(config.plugins ?? []), svgr()];
    if (process.env.STORYBOOK_BASE_PATH) {
      config.base = process.env.STORYBOOK_BASE_PATH;
    }
    return config;
  },
};

export default config;
