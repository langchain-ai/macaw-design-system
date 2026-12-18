import { useState } from 'react';
import type { ReactNode } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { BarChart, type BarChartSeries } from '../components/BarChart';
import { ChartCard } from '../components/ChartCard';
import { DonutChart, type DonutChartSegment } from '../components/DonutChart';
import { GroupedTabs } from '../components/GroupedTabs/GroupedTabs';
import { LineChart, type LineChartSeries } from '../components/LineChart';
import {
  MetricChart,
  type MetricChartUnit,
  formatMetricCurrency,
  formatMetricDate,
  formatMetricNumber,
} from '../components/MetricChart';
import { Select } from '../components/Select';
import { Text } from '../components/Text/Text';
import {
  getCategoricalFillChartColor,
  getCategoricalLineChartColor,
} from '../utils/chartColors';
import { cn } from '../utils/cn';

/**
 * Page-level recipes for LangSmith chart pages. They follow the
 * `frontend-charts` agent skill in the LangSmith repository. ChartCards tile
 * into one square panel, one date range drives every chart, and each
 * environment keeps one color. Single-component behavior, such as tooltips,
 * metric changes, and dual axes, lives in each chart's own stories.
 */
const meta: Meta = {
  title: 'LangSmith Examples/Charts',
  tags: ['a11y-test'],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
  },
};

export default meta;

type Story = StoryObj;

const DAY = 24 * 60 * 60 * 1_000;
const END = Date.UTC(2026, 11, 14);

const ENVIRONMENTS = [
  { id: 'production', label: 'Production', base: 1_200, latency: 180 },
  { id: 'staging', label: 'Staging', base: 420, latency: 240 },
  { id: 'development', label: 'Development', base: 160, latency: 310 },
] as const;

type EnvironmentId = (typeof ENVIRONMENTS)[number]['id'];

const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
];

const formatDay = (value: number) =>
  formatMetricDate(value, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const getDays = (count: number) =>
  Array.from({ length: count }, (_, index) => END - (count - 1 - index) * DAY);

// Deterministic mock values keyed by date, so stories and screenshots stay
// stable and a wider date range adds days without changing the ones on screen.
const FIXTURE_START = END - 29 * DAY;
const dayNumber = (day: number) => Math.round((day - FIXTURE_START) / DAY);

const getTraces = (environmentIndex: number, day: number) => {
  const { base } = ENVIRONMENTS[environmentIndex];
  const index = dayNumber(day);
  const wave = Math.sin(index * 0.9 + environmentIndex) * 0.15;
  return Math.round(base * (1 + wave) + index * base * 0.01);
};

const getErrorRate = (environmentIndex: number, day: number) =>
  Math.round(
    (1.5 +
      environmentIndex * 0.8 +
      Math.sin(dayNumber(day) + environmentIndex) * 0.4) *
      10
  ) / 10;

const getLatency = (environmentIndex: number, day: number) => {
  const { latency } = ENVIRONMENTS[environmentIndex];
  return Math.round(
    latency + Math.cos(dayNumber(day) * 0.7 + environmentIndex) * 30
  );
};

const getSpend = (environmentIndex: number, day: number) =>
  Math.round(getTraces(environmentIndex, day) * 0.4) / 100;

// Each day's latencies follow a log-logistic distribution around that day's
// P50. Its CDF has a closed form, so percentiles across days and environments
// come from weighting each day's CDF by its trace count, not from taking
// percentiles of the daily medians.
const LATENCY_SPREAD = 0.35;

type LatencyBucket = { median: number; traces: number };

const shareBelow = (bucket: LatencyBucket, latency: number) =>
  1 / (1 + (bucket.median / latency) ** (1 / LATENCY_SPREAD));

const latencyPercentile = (
  buckets: readonly LatencyBucket[],
  share: number
) => {
  const totalTraces = buckets.reduce((sum, bucket) => sum + bucket.traces, 0);
  let low = 0;
  let high = Math.max(...buckets.map((bucket) => bucket.median)) * 100;
  for (let step = 0; step < 50; step += 1) {
    const mid = (low + high) / 2;
    const below = buckets.reduce(
      (sum, bucket) => sum + bucket.traces * shareBelow(bucket, mid),
      0
    );
    if (below < share * totalTraces) low = mid;
    else high = mid;
  }
  return Math.round(high);
};

// Headline numbers come from the same daily values the charts plot, so the
// metric cards always match the selected range and environments.
const summarize = (
  environmentIndexes: readonly number[],
  days: readonly number[]
) => {
  let traces = 0;
  let spend = 0;
  let errors = 0;
  const latencies: LatencyBucket[] = [];
  for (const environmentIndex of environmentIndexes) {
    for (const day of days) {
      const dayTraces = getTraces(environmentIndex, day);
      traces += dayTraces;
      spend += getSpend(environmentIndex, day);
      errors += (dayTraces * getErrorRate(environmentIndex, day)) / 100;
      latencies.push({
        median: getLatency(environmentIndex, day),
        traces: dayTraces,
      });
    }
  }
  return {
    traces,
    spend,
    errors: Math.round(errors),
    errorRate: `${((errors / traces) * 100).toFixed(1)}%`,
    p50Latency: latencyPercentile(latencies, 0.5),
    p99Latency: latencyPercentile(latencies, 0.99),
  };
};

// Colors come from each environment's fixed position, not its position in the
// filtered list, so filtering never repaints the remaining environments.
const lineColor = (environmentIndex: number) =>
  getCategoricalLineChartColor(environmentIndex);
const fillColor = (environmentIndex: number) =>
  getCategoricalFillChartColor(environmentIndex);

// Two metrics go side by side earlier than three, since each still has room.
const MetricRow = ({
  metrics,
}: {
  metrics: readonly { title: string; value: string; unit?: MetricChartUnit }[];
}) => {
  const twoUp = metrics.length === 2;
  return (
    <div
      className={cn(
        'grid min-w-0 grid-cols-1',
        twoUp ? '@[30rem]:grid-cols-2' : '@[40rem]:grid-cols-3'
      )}
    >
      {metrics.map((metric, index) => (
        <ChartCard
          key={metric.title}
          title={metric.title}
          contentClassName="py-space-2"
          className={cn(
            'min-h-28',
            index > 0 &&
              (twoUp
                ? 'border-t-0 @[30rem]:border-l-0 @[30rem]:border-t'
                : 'border-t-0 @[40rem]:border-l-0 @[40rem]:border-t')
          )}
        >
          {/* Centered under the title in a card with a minimum height, so the
              skeleton fits, an error can grow, and the extra height splits
              evenly above and below the number. */}
          <MetricChart
            size="lg"
            value={metric.value}
            unit={metric.unit}
            className="flex-1 justify-center"
          />
        </ChartCard>
      ))}
    </div>
  );
};

const RecipeNote = ({ children }: { children: ReactNode }) => (
  <Text variant="sm" color="secondary">
    {children}
  </Text>
);

const RecipePage = ({
  title,
  note,
  controls,
  children,
}: {
  title: string;
  note: ReactNode;
  controls?: ReactNode;
  children: ReactNode;
}) => (
  <main className="min-h-screen bg-surface-level-1 text-primary">
    <div className="mx-auto flex max-w-5xl flex-col gap-space-5 px-space-5 py-space-6">
      <header className="flex flex-col gap-space-1">
        {/* ChartCard titles are h3, so the page title is the h2 above them. */}
        <Text as="h2" variant="h2">
          {title}
        </Text>
        <RecipeNote>{note}</RecipeNote>
      </header>
      {controls && (
        <div className="flex flex-wrap items-center gap-space-2">
          {controls}
        </div>
      )}
      {children}
    </div>
  </main>
);

export const DashboardPanel: Story = {
  name: 'Dashboard panel',
  render: function DashboardPanelStory() {
    const [range, setRange] = useState('7');
    const [environment, setEnvironment] = useState<'all' | EnvironmentId>(
      'all'
    );

    const days = getDays(Number(range));
    const environments = ENVIRONMENTS.map((item, index) => ({
      ...item,
      index,
    })).filter((item) => environment === 'all' || item.id === environment);

    const traceSeries: LineChartSeries[] = environments.map((item) => ({
      id: item.id,
      label: item.label,
      color: lineColor(item.index),
      points: days.map((x) => ({ x, y: getTraces(item.index, x) })),
    }));

    const spendSeries: BarChartSeries[] = environments.map((item) => ({
      id: item.id,
      label: item.label,
      color: fillColor(item.index),
      data: days.map((x) => ({
        category: formatDay(x),
        value: getSpend(item.index, x),
      })),
    }));

    const spendSegments: DonutChartSegment[] = spendSeries.map(
      (series, index) => ({
        id: series.id,
        label: environments[index].label,
        color: fillColor(environments[index].index),
        value:
          Math.round(
            series.data.reduce((total, bar) => total + (bar.value ?? 0), 0) *
              100
          ) / 100,
      })
    );
    const summary = summarize(
      environments.map((item) => item.index),
      days
    );

    const metrics = [
      {
        title: 'Traces',
        value: formatMetricNumber(summary.traces),
        unit: 'traces' as const,
      },
      { title: 'Error Rate', value: summary.errorRate },
      {
        title: 'P50 Latency',
        value: String(summary.p50Latency),
        unit: 'milliseconds' as const,
      },
    ];

    return (
      <RecipePage
        title="Usage"
        note="Size each card by its content. Metrics share a row, a wide trend sits beside a smaller breakdown, and a long daily series takes the full row. One date range and one filter drive every card."
        controls={
          <>
            <Select
              size="sm"
              aria-label="Date range"
              hideSearch
              value={range}
              onChange={(value) => value && setRange(value)}
              triggerClassName="w-40"
              options={RANGES}
            />
            <Select
              size="sm"
              aria-label="Environment"
              hideSearch
              value={environment}
              onChange={(value) =>
                value && setEnvironment(value as typeof environment)
              }
              triggerClassName="w-44"
              options={[
                { value: 'all', label: 'All environments' },
                ...ENVIRONMENTS.map((item) => ({
                  value: item.id,
                  label: item.label,
                })),
              ]}
            />
          </>
        }
      >
        <section
          aria-label="Usage charts"
          className="flex min-w-0 flex-col @container"
        >
          <MetricRow metrics={metrics} />
          <div className="grid min-w-0 grid-cols-1 @[52rem]:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
            <ChartCard
              title="Trace Count"
              description="Per day, by environment"
              className="h-80 border-t-0"
            >
              <div className="min-h-0 w-full flex-1">
                <LineChart
                  aria-label="Trace count per day by environment"
                  series={traceSeries}
                  showLegend={traceSeries.length > 1}
                  grid={{ columns: false }}
                  formatXValue={formatDay}
                  yAxes={[
                    {
                      id: 'traces',
                      formatValue: (value) => formatMetricNumber(value),
                    },
                  ]}
                />
              </div>
            </ChartCard>
            <ChartCard
              title="Spend Share"
              description="By environment"
              className="h-80 border-t-0 @[52rem]:border-l-0"
            >
              <div className="min-h-0 w-full flex-1">
                <DonutChart
                  aria-label="Spend share by environment"
                  segments={spendSegments}
                  centerNumber={formatMetricCurrency(summary.spend, {
                    maximumFractionDigits: 1,
                  })}
                  centerDescriptor="total"
                  legendProps={{ layout: 'inline' }}
                />
              </div>
            </ChartCard>
          </div>
          <ChartCard
            title="Spend ($)"
            description="Per day, by environment"
            className="h-80 border-t-0"
          >
            <div className="min-h-0 w-full flex-1">
              <BarChart
                aria-label="Spend per day by environment"
                series={spendSeries}
                mode="stacked"
                valueAxes={[
                  {
                    id: 'spend',
                    formatValue: (value) => formatMetricCurrency(value),
                  },
                ]}
              />
            </div>
          </ChartCard>
        </section>
      </RecipePage>
    );
  },
};

type Job = 'Cost' | 'Latency' | 'Quality';

export const SplitByJob: Story = {
  name: 'Split by job',
  render: function SplitByJobStory() {
    const [range, setRange] = useState('7');
    const [job, setJob] = useState<Job>('Cost');
    const days = getDays(Number(range));

    const summary = summarize(
      ENVIRONMENTS.map((_, index) => index),
      days
    );

    const seriesFor = (
      getValue: (environmentIndex: number, day: number) => number
    ): LineChartSeries[] =>
      ENVIRONMENTS.map((item, index) => ({
        id: item.id,
        label: item.label,
        color: lineColor(index),
        points: days.map((x) => ({ x, y: getValue(index, x) })),
      }));

    const views: Record<
      Job,
      {
        metrics: { title: string; value: string; unit?: MetricChartUnit }[];
        chartTitle: string;
        series: LineChartSeries[];
        formatValue: (value: number) => string;
      }
    > = {
      Cost: {
        metrics: [
          {
            title: 'Spend',
            value: formatMetricCurrency(summary.spend, {
              maximumFractionDigits: 1,
            }),
          },
          {
            title: 'Cost per Trace',
            value: formatMetricCurrency(summary.spend / summary.traces, {
              maximumFractionDigits: 3,
            }),
          },
        ],
        chartTitle: 'Spend ($)',
        series: seriesFor(getSpend),
        formatValue: (value) => formatMetricCurrency(value),
      },
      Latency: {
        metrics: [
          {
            title: 'P50 Latency',
            value: String(summary.p50Latency),
            unit: 'milliseconds',
          },
          {
            title: 'P99 Latency',
            value: String(summary.p99Latency),
            unit: 'milliseconds',
          },
        ],
        chartTitle: 'P50 Latency (ms)',
        series: seriesFor(getLatency),
        formatValue: (value) => `${value} ms`,
      },
      Quality: {
        metrics: [
          { title: 'Error Rate', value: summary.errorRate },
          {
            title: 'Failed Traces',
            value: formatMetricNumber(summary.errors),
            unit: 'traces',
          },
        ],
        chartTitle: 'Error Rate (%)',
        series: seriesFor(getErrorRate),
        formatValue: (value) => `${value}%`,
      },
    };
    const view = views[job];

    return (
      <RecipePage
        title="Monitoring"
        note="When a page needs more than 6 charts for different jobs, split them with GroupedTabs and name each tab after its job. The date range stays above the tabs and keeps its value. In the app, store the active tab in the URL."
        controls={
          <Select
            size="sm"
            aria-label="Date range"
            hideSearch
            value={range}
            onChange={(value) => value && setRange(value)}
            triggerClassName="w-40"
            options={RANGES}
          />
        }
      >
        <GroupedTabs<Job>
          size="sm"
          className="self-start"
          value={job}
          onChange={setJob}
          options={(['Cost', 'Latency', 'Quality'] as const).map((value) => ({
            value,
            display: value,
          }))}
        />
        <section
          aria-label={`${job} charts`}
          className="flex min-w-0 flex-col @container"
        >
          <MetricRow metrics={view.metrics} />
          <ChartCard
            title={view.chartTitle}
            description="Per day, by environment"
            className="h-80 border-t-0"
          >
            <div className="min-h-0 w-full flex-1">
              <LineChart
                aria-label={`${view.chartTitle} per day by environment`}
                series={view.series}
                grid={{ columns: false }}
                formatXValue={formatDay}
                yAxes={[{ id: job, formatValue: view.formatValue }]}
              />
            </div>
          </ChartCard>
        </section>
      </RecipePage>
    );
  },
};

const twoMeasureDays = getDays(14);

const splitTraceSeries: LineChartSeries[] = ENVIRONMENTS.map((item, index) => ({
  id: item.id,
  label: item.label,
  color: lineColor(index),
  points: twoMeasureDays.map((x) => ({
    x,
    y: getTraces(index, x),
  })),
}));

const splitLatencySeries: LineChartSeries[] = ENVIRONMENTS.map(
  (item, index) => ({
    id: item.id,
    label: item.label,
    color: lineColor(index),
    points: twoMeasureDays.map((x) => ({
      x,
      y: getLatency(index, x),
    })),
  })
);

export const SplitCharts: Story = {
  name: 'Split charts instead of dual axis',
  render: () => (
    <RecipePage
      title="Requests and Latency by Environment"
      note="When either measure has more than one series, stack two charts with the same x range instead of adding a second y axis."
    >
      <section aria-label="Requests and latency" className="flex flex-col">
        <ChartCard title="Requests" className="h-72">
          <div className="min-h-0 w-full flex-1">
            <LineChart
              aria-label="Requests per day by environment"
              series={splitTraceSeries}
              grid={{ columns: false }}
              formatXValue={formatDay}
              yAxes={[
                {
                  id: 'requests',
                  formatValue: (value) => formatMetricNumber(value),
                },
              ]}
            />
          </div>
        </ChartCard>
        <ChartCard title="P50 Latency (ms)" className="h-72 border-t-0">
          <div className="min-h-0 w-full flex-1">
            <LineChart
              aria-label="P50 latency per day by environment"
              series={splitLatencySeries}
              showLegend={false}
              grid={{ columns: false }}
              formatXValue={formatDay}
              yAxes={[{ id: 'latency', formatValue: (value) => `${value} ms` }]}
            />
          </div>
        </ChartCard>
      </section>
    </RecipePage>
  ),
};
