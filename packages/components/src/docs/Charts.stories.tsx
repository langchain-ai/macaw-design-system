import type { ReactNode } from 'react';

import { linkTo } from '@storybook/addon-links';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { BarChart, type BarChartSeries } from '../components/BarChart';
import { Button } from '../components/Button';
import { ChartCard } from '../components/ChartCard';
import { ChartLegend } from '../components/ChartLegend';
import {
  ChartTooltip,
  ChartTooltipBody,
  ChartTooltipHeader,
  ChartTooltipRow,
} from '../components/ChartTooltip';
import { DonutChart, type DonutChartSegment } from '../components/DonutChart';
import { LineChart, type LineChartSeries } from '../components/LineChart';
import { MetricChart } from '../components/MetricChart';
import { SparkLineChart } from '../components/SparkLineChart';
import { Text } from '../components/Text';
import { TopList, type TopListItem } from '../components/TopList';
import { ArrowRightRegularIcon } from '../icons/WeightedPhosphorIcons';
import {
  CHART_CATEGORICAL_FILL_COLORS,
  CHART_CATEGORICAL_LINE_COLORS,
  CHART_COMPARISON_COLORS,
  CHART_OTHER_COLOR,
  CHART_STATUS_COLORS,
  CHART_STATUS_FILL_COLORS,
} from '../utils/chartColors';

const meta: Meta = {
  title: 'Components/Charts',
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj;

const categories = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const toBarSeries = (
  id: string,
  label: string,
  values: readonly number[]
): BarChartSeries => ({
  id,
  label,
  data: values.map((value, index) => ({ category: categories[index], value })),
});

const barSeries: readonly BarChartSeries[] = [
  toBarSeries('production', 'Production', [42, 54, 48, 68, 76, 72, 88]),
  toBarSeries('staging', 'Staging', [24, 32, 28, 38, 34, 44, 46]),
  toBarSeries('development', 'Development', [12, 16, 14, 18, 20, 17, 22]),
];

const lineSeries: readonly LineChartSeries[] = [
  {
    id: 'production',
    label: 'Production',
    points: [42, 54, 48, 68, 76, 72, 88].map((y, x) => ({ x, y })),
  },
  {
    id: 'staging',
    label: 'Staging',
    points: [24, 32, 28, 38, 34, 44, 46].map((y, x) => ({ x, y })),
  },
  {
    id: 'development',
    label: 'Development',
    points: [12, 16, 14, 18, 20, 17, 22].map((y, x) => ({ x, y })),
  },
];

const donutSegments: readonly DonutChartSegment[] = [
  {
    id: 'production',
    label: 'Production',
    value: 1_284,
    color: CHART_CATEGORICAL_FILL_COLORS[0],
  },
  {
    id: 'staging',
    label: 'Staging',
    value: 442,
    color: CHART_CATEGORICAL_FILL_COLORS[1],
  },
  {
    id: 'development',
    label: 'Development',
    value: 126,
    color: CHART_CATEGORICAL_FILL_COLORS[2],
  },
];

const donutTotal = donutSegments.reduce(
  (total, segment) => total + segment.value,
  0
);

const topListItems: readonly TopListItem[] = [
  {
    id: 'claude-sonnet',
    label: 'Claude Sonnet',
    value: 2_320,
    color: CHART_CATEGORICAL_FILL_COLORS[3],
  },
  {
    id: 'gpt-5',
    label: 'GPT-5',
    value: 1_910,
    color: CHART_CATEGORICAL_FILL_COLORS[4],
  },
  {
    id: 'gemini-pro',
    label: 'Gemini Pro',
    value: 1_520,
    color: CHART_CATEGORICAL_FILL_COLORS[5],
  },
  {
    id: 'other',
    label: 'Other',
    value: 820,
    color: CHART_OTHER_COLOR,
  },
];

const sparkLineData = [8, 13, 10, 19, 16, 24].map((y, x) => ({ x, y }));

const ChartOverviewCard = ({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}) => (
  <ChartCard
    title={title}
    description={description}
    className={className}
    contentClassName="min-h-0"
    headerActions={
      <Button
        size="xs"
        color="secondary"
        variant="outlined"
        rightDecorator={ArrowRightRegularIcon}
        onClick={linkTo(`Components/Charts/${title}`)}
      >
        Component page
      </Button>
    }
  >
    {children}
  </ChartCard>
);

const Swatches = ({ colors }: { colors: readonly string[] }) => (
  <div className="grid grid-cols-2 gap-space-3 sm:grid-cols-4 lg:grid-cols-5">
    {colors.map((color, index) => (
      <div key={color} className="flex items-center gap-space-2">
        <div
          className="size-8 shrink-0 rounded-sm border border-subtle"
          style={{ backgroundColor: color }}
        />
        <Text variant="xs" color="secondary">
          {index + 1}
        </Text>
      </div>
    ))}
  </div>
);

export const Overview: Story = {
  render: () => (
    <div className="flex max-w-7xl flex-col gap-space-6">
      <div className="flex max-w-3xl flex-col gap-space-2">
        <Text variant="h2" weight="semibold">
          Charts overview
        </Text>
        <Text variant="body" color="secondary">
          Shared chart renderers and the supporting components available from
          the design system. Each component's own stories cover its behavior.
          For how LangSmith pages lay out several charts, see LangSmith
          Examples/Charts.
        </Text>
      </div>
      <section
        aria-label="Chart components"
        className="flex min-w-0 flex-col @container"
      >
        <div className="grid min-w-0 grid-cols-1 @[52rem]:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
          <ChartOverviewCard
            title="BarChart"
            description="Grouped or stacked categorical values."
            className="h-[22rem]"
          >
            <div className="min-h-0 w-full flex-1">
              <BarChart
                aria-label="Requests by environment"
                series={barSeries}
              />
            </div>
          </ChartOverviewCard>
          <ChartOverviewCard
            title="DonutChart"
            description="Part-to-whole data with an optional legend."
            className="h-[22rem] border-t-0 @[52rem]:border-l-0 @[52rem]:border-t"
          >
            <div className="min-h-0 w-full flex-1">
              <DonutChart
                aria-label="Requests by environment"
                segments={donutSegments}
                centerNumber="1.9K"
                centerDescriptor="requests"
                legendProps={{ layout: 'inline' }}
              />
            </div>
          </ChartOverviewCard>
        </div>
        <div className="grid min-w-0 grid-cols-1 @[52rem]:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
          <ChartOverviewCard
            title="LineChart"
            description="One or more numeric series over an x-axis."
            className="h-[22rem] border-t-0"
          >
            <div className="min-h-0 w-full flex-1">
              <LineChart
                aria-label="Requests by environment"
                series={lineSeries}
                xScale="band"
                xTickValues={categories.map((_, index) => index)}
                formatXValue={(value) => categories[value] ?? ''}
              />
            </div>
          </ChartOverviewCard>
          <ChartOverviewCard
            title="TopList"
            description="Ranked categorical values with end labels."
            className="h-[22rem] border-t-0 @[52rem]:border-l-0"
          >
            <div className="min-h-0 w-full flex-1">
              <TopList
                aria-label="Top models by runs"
                items={topListItems}
                valueAxisLabel="Runs"
              />
            </div>
          </ChartOverviewCard>
        </div>
        <div className="grid min-w-0 grid-cols-1 @[40rem]:grid-cols-3">
          <ChartOverviewCard
            title="MetricChart"
            description="A metric value with optional secondary context."
            className="h-64 border-t-0"
          >
            <MetricChart
              value="1.28M"
              size="xl"
              layout="centered"
              secondaryContent={
                <Text variant="sm" color="secondary">
                  traces this week
                </Text>
              }
              className="flex-1"
            />
          </ChartOverviewCard>
          <ChartOverviewCard
            title="SparkLineChart"
            description="Compact, non-interactive trend context."
            className="h-64 border-t-0 @[40rem]:border-l-0"
          >
            <SparkLineChart
              data={sparkLineData}
              aria-label="Weekly request trend"
              className="h-40 w-full"
            />
          </ChartOverviewCard>
          <ChartOverviewCard
            title="ChartLegend"
            description="Inline or list labels with optional filtering."
            className="h-64 border-t-0 @[40rem]:border-l-0"
          >
            <ChartLegend
              items={donutSegments.map((segment) => ({
                id: segment.id,
                label: segment.label,
                markerColor: segment.color,
                value: `${Math.round((segment.value / donutTotal) * 100)}%`,
              }))}
            />
          </ChartOverviewCard>
        </div>
        <div className="grid min-w-0 grid-cols-1 @[40rem]:grid-cols-2">
          <ChartOverviewCard
            title="ChartTooltip"
            description="Consistent headers, rows, markers, and totals."
            className="h-64 border-t-0"
          >
            <ChartTooltip>
              <ChartTooltipHeader title="Aug 25, 2026" />
              <ChartTooltipBody>
                <ChartTooltipRow
                  label="Production"
                  markerColor={CHART_CATEGORICAL_LINE_COLORS[0]}
                  value="1,284"
                />
                <ChartTooltipRow
                  label="Staging"
                  markerColor={CHART_CATEGORICAL_LINE_COLORS[1]}
                  value="442"
                />
                <ChartTooltipRow
                  label="Development"
                  markerColor={CHART_CATEGORICAL_LINE_COLORS[2]}
                  value="126"
                />
                <ChartTooltipRow label="Total" value="1,852" variant="total" />
              </ChartTooltipBody>
            </ChartTooltip>
          </ChartOverviewCard>
          <ChartOverviewCard
            title="ChartCard"
            description="The shared shell for dashboard visualizations."
            className="h-64 border-t-0 @[40rem]:border-l-0"
          >
            <div className="flex flex-1 items-center justify-center rounded-md bg-surface-level-2">
              <Text variant="sm" color="tertiary">
                Feature-owned chart content
              </Text>
            </div>
          </ChartOverviewCard>
        </div>
      </section>
    </div>
  ),
};

export const LegendHoverAndFocus: Story = {
  name: 'Legend hover and focus',
  parameters: {
    docs: {
      description: {
        story:
          'Hover a legend item or focus it with the keyboard to emphasize its category and dim the other chart marks. Move the pointer away or move focus out of the item to restore every category.',
      },
    },
  },
  render: () => (
    <div className="flex max-w-7xl flex-col gap-space-6">
      <div className="flex max-w-3xl flex-col gap-space-2">
        <Text variant="h2" weight="semibold">
          Legend hover and focus
        </Text>
        <Text variant="body" color="secondary">
          Hover a legend item or use Tab to focus it. The matching category
          stays at full color while the other categories dim.
        </Text>
      </div>
      <section
        aria-label="Requests by environment"
        className="grid grid-cols-1 lg:grid-cols-3"
      >
        <ChartCard
          title="Line chart"
          description="Requests by environment"
          className="h-96"
          contentClassName="min-h-0"
        >
          <LineChart
            aria-label="Line chart requests by environment"
            series={lineSeries}
            xScale="band"
            xTickValues={categories.map((_, index) => index)}
            formatXValue={(value) => categories[value] ?? ''}
            showPoints
            shouldAnimate={false}
          />
        </ChartCard>
        <ChartCard
          title="Bar chart"
          description="Requests by environment"
          className="h-96 border-t-0 lg:border-l-0 lg:border-t"
          contentClassName="min-h-0"
        >
          <BarChart
            aria-label="Bar chart requests by environment"
            series={barSeries}
            shouldAnimate={false}
          />
        </ChartCard>
        <ChartCard
          title="Donut chart"
          description="Requests by environment"
          className="h-96 border-t-0 lg:border-l-0 lg:border-t"
          contentClassName="min-h-0"
        >
          <DonutChart
            aria-label="Donut chart requests by environment"
            segments={donutSegments}
            centerNumber="1.9K"
            centerDescriptor="requests"
            legendProps={{ layout: 'inline' }}
            shouldAnimate={false}
          />
        </ChartCard>
      </section>
    </div>
  ),
};

export const Colors: Story = {
  render: () => (
    <div className="flex max-w-4xl flex-col gap-space-6">
      <div className="flex max-w-3xl flex-col gap-space-2">
        <Text variant="h2" weight="semibold">
          Chart colors
        </Text>
        <Text variant="body" color="secondary">
          These semantic palettes update with the active Storybook theme.
        </Text>
      </div>
      <section className="flex flex-col gap-space-3">
        <Text variant="h3" weight="semibold">
          Line categorical
        </Text>
        <Text variant="sm" color="secondary">
          Use for line strokes. Neighboring entries deliberately alternate
          distant hues.
        </Text>
        <Swatches colors={CHART_CATEGORICAL_LINE_COLORS} />
      </section>

      <section className="flex flex-col gap-space-3">
        <Text variant="h3" weight="semibold">
          Filled-mark categorical
        </Text>
        <Text variant="sm" color="secondary">
          Use for bars, areas, donuts, waterfalls, and other filled marks.
        </Text>
        <Swatches colors={CHART_CATEGORICAL_FILL_COLORS} />
      </section>

      <section className="flex flex-col gap-space-3">
        <Text variant="h3" weight="semibold">
          Dataset and Experiment comparison palette
        </Text>
        <Text variant="sm" color="secondary">
          Uses paired shades of blue, orange, magenta, acid, and purple.
        </Text>
        <Swatches colors={CHART_COMPARISON_COLORS} />
      </section>

      <section className="flex flex-col gap-space-3">
        <Text variant="h3" weight="semibold">
          Semantic lines, markers, and Other
        </Text>
        <Text variant="sm" color="secondary">
          Reserve semantic colors for positive, warning, and negative meaning.
          Gray is reserved for aggregated “Other” data.
        </Text>
        <Swatches
          colors={[
            CHART_STATUS_COLORS.positive,
            CHART_STATUS_COLORS.warning,
            CHART_STATUS_COLORS.negative,
            CHART_STATUS_COLORS.negativeSubtle,
            CHART_OTHER_COLOR,
          ]}
        />
      </section>
      <section className="flex flex-col gap-space-3">
        <Text variant="h3" weight="semibold">
          Semantic filled marks
        </Text>
        <Text variant="sm" color="secondary">
          Uses lower-luminance status colors for large bars, areas, and donuts.
        </Text>
        <Swatches colors={Object.values(CHART_STATUS_FILL_COLORS)} />
      </section>
    </div>
  ),
};
