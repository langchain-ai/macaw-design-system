import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  formatMetricCurrency,
  formatMetricDate,
  formatMetricDuration,
  formatMetricNumber,
  formatMetricTime,
  MetricChart,
} from '.';
import { ArrowDownIcon, ArrowUpIcon } from '../../icons/PaddedPhosphorIcons';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge';
import { ChartCard } from '../ChartCard';
import { Icon } from '../Icon';
import { Text } from '../Text';

const meta: Meta<typeof MetricChart> = {
  title: 'Components/Charts/MetricChart',
  component: MetricChart,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Displays a metric value with optional composable secondary content. Use its formatter helpers for compact numbers, currency, dates, times, and durations. Date/time helpers also work in chart axis and tooltip callbacks: pass individual Intl fields (for example, month/day or hour/minute) or dateStyle/timeStyle presets, without mixing fields and presets. Defaults are a medium date and a short time; locale and timeZone are configurable.',
      },
    },
  },
  tags: ['autodocs', 'statistic', 'metric', 'number', 'trend'],
  argTypes: {
    layout: {
      control: 'select',
      options: ['default', 'centered'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const ValueOnly: Story = {
  args: {
    value: '1,248,392',
  },
  render: (args) => <MetricChart {...args} className="flex-1 justify-center" />,
};

export const FormattedValues: Story = {
  render: () => {
    const date = Date.UTC(2026, 0, 15, 17, 30);
    const examples = [
      { title: 'Compact number', value: formatMetricNumber(200_000_000) },
      { title: 'Currency', value: formatMetricCurrency(12_500) },
      { title: 'Date', value: formatMetricDate(date, { timeZone: 'UTC' }) },
      { title: 'Time', value: formatMetricTime(date, { timeZone: 'UTC' }) },
      {
        title: 'Duration',
        value: formatMetricDuration(842, { unit: 'millisecond' }),
      },
    ];

    return (
      <div className="grid grid-cols-5">
        {examples.map((example, index) => (
          <ChartCard
            key={example.title}
            title={example.title}
            className={cn('h-28', index > 0 && 'border-l-0')}
          >
            <MetricChart
              value={example.value}
              className="flex-1 justify-center"
            />
          </ChartCard>
        ))}
      </div>
    );
  },
};

export const SecondaryContent: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Keep secondary content to one line that gives the change and names its window. Color the change by whether it is good or bad for the reader, not by its direction: rising spend is error, falling latency is success, and a change with no good or bad meaning stays secondary. Use `text-success-primary` for success text, because `Text color="success"` is below 4.5:1 contrast on white at these sizes.',
      },
    },
  },
  args: {
    value: '$5.67',
    secondaryContent: (
      <>
        <Icon
          icon={ArrowUpIcon}
          size="sm"
          className="text-error-secondary"
          role="img"
          aria-label="Increase"
        />
        <Text variant="sm" color="error">
          17.5%
        </Text>
        <Text variant="sm" color="secondary">
          vs. prev week
        </Text>
      </>
    ),
  },
  render: (args) => (
    <div className="grid grid-cols-3">
      <ChartCard title="Weekly Spend" className="h-32 w-72">
        <MetricChart {...args} className="flex-1 justify-center" />
      </ChartCard>
      <ChartCard title="P50 Latency" className="h-32 w-72 border-l-0">
        <MetricChart
          value="212"
          unit="milliseconds"
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Icon
                icon={ArrowDownIcon}
                size="sm"
                className="text-success-secondary"
                role="img"
                aria-label="Decrease"
              />
              <Text variant="sm" className="text-success-primary">
                8%
              </Text>
              <Text variant="sm" color="secondary">
                vs. prev week
              </Text>
            </>
          }
        />
      </ChartCard>
      <ChartCard title="Evaluation Quality" className="h-32 w-72 border-l-0">
        <MetricChart
          value={98.7}
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Badge size="sm" color="success">
                Healthy
              </Badge>
              <Text variant="sm" color="secondary">
                quality score
              </Text>
            </>
          }
        />
      </ChartCard>
    </div>
  ),
};

export const SizeVariants: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'XL scales to the available card width after padding, caps at 80px, and stays on one line.',
      },
    },
  },
  render: () => (
    <div className="flex flex-wrap gap-space-4">
      <ChartCard title="Small" className="h-20 w-56">
        <MetricChart
          size="sm"
          value="1,248,392"
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Icon
                icon={ArrowDownIcon}
                size="sm"
                className="text-error-secondary"
                role="img"
                aria-label="Decrease"
              />
              <Text variant="xs" color="error">
                17.5%
              </Text>
              <Text variant="xs" color="secondary">
                vs. prev week
              </Text>
            </>
          }
        />
      </ChartCard>
      <ChartCard title="Medium" className="h-32 w-56">
        <MetricChart
          size="md"
          value="1,248,392"
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Badge size="sm" color="success">
                Healthy
              </Badge>
              <Text variant="sm" color="secondary">
                vs. prev week
              </Text>
            </>
          }
        />
      </ChartCard>
      <ChartCard title="Large" className="h-32 w-56">
        <MetricChart
          size="lg"
          value="1,248,392"
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Icon
                icon={ArrowUpIcon}
                size="sm"
                className="text-success-secondary"
                role="img"
                aria-label="Increase"
              />
              <Text variant="md" color="success">
                5%
              </Text>
              <Text variant="md" color="secondary">
                vs. prev week
              </Text>
            </>
          }
        />
      </ChartCard>
      <ChartCard title="Extra large" className="h-48 w-80">
        <MetricChart
          size="xl"
          value="1,248,392"
          className="flex-1 justify-center"
          secondaryContent={
            <>
              <Icon
                icon={ArrowUpIcon}
                size="sm"
                className="text-success-secondary"
                role="img"
                aria-label="Increase"
              />
              <Text variant="body" color="success">
                5%
              </Text>
              <Text variant="body" color="secondary">
                vs. prev week
              </Text>
            </>
          }
        />
      </ChartCard>
    </div>
  ),
};
