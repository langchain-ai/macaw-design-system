import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useTooltipInPortal } from '@visx/tooltip';

import {
  LineChart,
  type LineChartInteractionDatum,
  type LineChartSelectionRange,
  type LineChartSeries,
} from '.';
import zIndices from '../../utils/zIndices';
import { ChartCard } from '../ChartCard';
import {
  ChartTooltip,
  ChartTooltipBody,
  ChartTooltipHeader,
  ChartTooltipRow,
} from '../ChartTooltip';
import { formatMetricDate, formatMetricTime } from '../MetricChart';
import { Text } from '../Text';

// The portal wrapper only positions the tooltip. ChartTooltip draws the
// surface, and pointer events pass through to the chart.
const TOOLTIP_STYLE = {
  position: 'fixed',
  background: 'transparent',
  border: 'none',
  boxShadow: 'none',
  padding: 0,
  pointerEvents: 'none',
  zIndex: zIndices.tooltip,
} as const;

const TOOLTIP_TOP = 8;

const DAY = 24 * 60 * 60 * 1_000;
const START = Date.UTC(2026, 7, 10);
const numberFormatter = new Intl.NumberFormat('en-US');
const durationFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const formatDate = (value: number) =>
  formatMetricDate(value, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const productionSeries: LineChartSeries = {
  id: 'production',
  label: 'Production',
  points: [820, 910, 875, 1_040, 1_180, 1_120, 1_340].map((value, index) => ({
    x: START + index * DAY,
    y: value,
  })),
};

const requestSeries: readonly LineChartSeries[] = [
  productionSeries,
  {
    id: 'staging',
    label: 'Staging',
    points: [420, 510, 470, 620, 580, 710, 760].map((value, index) => ({
      x: START + index * DAY,
      y: value,
    })),
  },
  {
    id: 'development',
    label: 'Development',
    points: [180, 240, 220, 310, 290, 360, 410].map((value, index) => ({
      x: START + index * DAY,
      y: value,
    })),
  },
];

const toggleId = (
  current: ReadonlySet<string>,
  id: string
): ReadonlySet<string> => {
  const next = new Set(current);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
};

const meta = {
  title: 'Components/Charts/LineChart',
  component: LineChart,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A responsive line-chart renderer for one or more numeric series, including cumulative strokes with stacked-line. Set `variant="stacked-area"` to show additive series, such as counts, as a total and each series’ contribution. Linear x spacing is the default; use `xScale="band"` for evenly spaced buckets. Grid guides are solid by default, and each series can control width, dashes, opacity, and crosshair-marker visibility. Pointer callbacks expose both the nearest bucket (`x`) and raw domain position (`pointerX`) so consumers can own tooltips and brushing while the chart renders a controlled `selectionRange`. Axis baselines remain hidden, and the consumer owns domain-specific loading and transformations.',
      },
    },
  },
  argTypes: {
    shouldAnimate: {
      control: 'boolean',
      description:
        'Animates chart marks unless disabled or reduced motion is preferred.',
      table: { defaultValue: { summary: 'true' } },
    },
    series: {
      description:
        'Numeric series with optional color, y-axis assignment, stroke width, dash pattern, opacity, and active-marker visibility.',
    },
    variant: {
      control: 'inline-radio',
      options: ['line', 'stacked-line', 'stacked-area'],
      description:
        'Use line to compare how individual series change. Use stacked-line or stacked-area to show a total and each series’ contribution, only for same-unit values that add up, such as counts; never averages, rates, latency, or percentiles.',
      table: {
        type: { summary: "'line' | 'stacked-line' | 'stacked-area'" },
        defaultValue: { summary: 'line' },
      },
    },
    xScale: {
      description:
        'Use linear for elapsed-distance spacing or band for evenly spaced buckets.',
      table: {
        type: { summary: "'linear' | 'band'" },
        defaultValue: { summary: 'linear' },
      },
    },
    connectNulls: {
      description:
        'Connect valid observations across null values. Disable to render null values as gaps.',
      table: { defaultValue: { summary: 'true' } },
    },
    selectionRange: {
      description:
        'Controlled x-domain range rendered as a brush-selection overlay. Update it from pointer callbacks using `pointerX`.',
      table: { type: { summary: '{ from: number; to: number }' } },
    },
    yAxes: {
      description:
        'Optional axis definitions with domains, formatters, tick counts, or exact `tickValues`.',
    },
    grid: {
      description: 'Controls dashed grid-guide visibility and direction.',
      table: {
        type: {
          summary: 'false | { rows?: boolean; columns?: boolean }',
        },
        defaultValue: {
          summary: '{ rows: true, columns: true }',
        },
      },
    },
  },
  tags: ['autodocs', 'line graph', 'time series', 'trend', 'stacked area'],
  args: {
    'aria-label': 'Requests by environment',
    series: requestSeries,
    formatXValue: formatDate,
  },
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
      () => new Set()
    );

    return (
      <div className="mx-auto h-80 w-full max-w-3xl">
        <LineChart
          aria-label="Requests by environment"
          series={requestSeries}
          formatXValue={formatDate}
          selectedIds={selectedIds}
          legendProps={{
            onItemClick: (item) =>
              setSelectedIds((current) => toggleId(current, item.id)),
          }}
        />
      </div>
    );
  },
};

export const TimeAxis: Story = {
  render: () => (
    <div className="mx-auto h-80 w-full max-w-3xl">
      <LineChart
        aria-label="Hourly requests"
        series={[
          {
            ...productionSeries,
            points: productionSeries.points.map((point, index) => ({
              ...point,
              x: START + index * 60 * 60 * 1_000,
            })),
          },
        ]}
        formatXValue={(value) =>
          formatMetricTime(value, {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'UTC',
          })
        }
      />
    </div>
  ),
};

export const DenseTimeBuckets: Story = {
  name: 'Dense time buckets',
  render: () => (
    <div className="mx-auto h-80 w-full max-w-md">
      <LineChart
        aria-label="Requests in five-minute buckets"
        showLegend={false}
        xScale="band"
        xTickCount={6}
        series={[
          {
            id: 'requests',
            label: 'Requests',
            points: Array.from({ length: 145 }, (_, index) => ({
              x: START + index * 5 * 60_000,
              y: 10 + (index % 9),
            })),
          },
        ]}
        formatXValue={(value) =>
          formatMetricTime(value, {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
            timeZone: 'UTC',
          })
        }
      />
    </div>
  ),
};

export const NarrowWithListLegend: Story = {
  name: 'Narrow with list legend',
  render: () => {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
      () => new Set()
    );

    return (
      <div className="mx-auto h-[32rem] w-80 max-w-full">
        <LineChart
          aria-label="Requests by environment"
          series={requestSeries}
          formatXValue={formatDate}
          selectedIds={selectedIds}
          legendProps={{
            layout: 'list',
            onItemClick: (item) =>
              setSelectedIds((current) => toggleId(current, item.id)),
          }}
        />
      </div>
    );
  },
};

export const MissingData: Story = {
  name: 'Missing data',
  render: () => (
    <div className="mx-auto h-80 w-full max-w-3xl">
      <LineChart
        aria-label="Requests with collection gaps"
        connectNulls={false}
        series={[
          {
            id: 'requests',
            label: 'Requests',
            points: [820, 910, null, null, 1_180, 1_120, 1_340].map(
              (value, index) => ({
                x: START + index * DAY,
                y: value,
              })
            ),
          },
        ]}
        formatXValue={formatDate}
      />
    </div>
  ),
};

export const MultipleAxes: Story = {
  name: 'Multiple axes and units',
  render: () => (
    <div className="mx-auto h-80 w-full max-w-3xl">
      <LineChart
        aria-label="Request volume and latency"
        series={[
          {
            ...productionSeries,
            yAxisId: 'requests',
          },
          {
            id: 'latency',
            label: 'P50 latency',
            yAxisId: 'duration',
            points: [180, 210, 195, 260, 240, 290, 275].map((value, index) => ({
              x: START + index * DAY,
              y: value,
            })),
          },
        ]}
        yAxes={[
          {
            id: 'requests',
            label: 'Requests',
            formatValue: numberFormatter.format,
          },
          {
            id: 'duration',
            label: 'Latency (ms)',
            formatValue: (value) => `${durationFormatter.format(value)} ms`,
          },
        ]}
        grid={{ columns: false }}
        formatXValue={formatDate}
      />
    </div>
  ),
};

export const ThresholdBand: Story = {
  name: 'Threshold band and fixed ticks',
  render: () => (
    <div className="mx-auto h-80 w-full max-w-3xl">
      <LineChart
        aria-label="Production requests with warning threshold"
        series={[productionSeries]}
        showLegend={false}
        yAxes={[
          {
            id: 'requests',
            label: 'Requests',
            domain: [800, 1_400],
            formatValue: numberFormatter.format,
            tickValues: [800, 1_000, 1_200, 1_400],
          },
        ]}
        yBands={[
          {
            id: 'high-volume',
            from: 1_200,
            color: 'var(--bg-warning)',
            opacity: 0.5,
          },
        ]}
        xTickValues={[0, 2, 4, 6].map((index) => START + index * DAY)}
        formatXValue={formatDate}
      />
    </div>
  ),
};

export const VerticalMarkers: Story = {
  name: 'Vertical markers for events',
  parameters: {
    docs: {
      description: {
        story:
          'Mark a moment on the x axis, such as a deploy. Use the `error` ' +
          'variant for an incident or failure.',
      },
    },
  },
  render: () => (
    <div className="mx-auto h-80 w-full max-w-3xl">
      <LineChart
        aria-label="Production requests around a deploy"
        series={[productionSeries]}
        showLegend={false}
        yAxes={[
          {
            id: 'requests',
            label: 'Requests',
            formatValue: numberFormatter.format,
          },
        ]}
        verticalMarkers={[
          { id: 'deploy', x: START + 2 * DAY, label: 'Deploy' },
          {
            id: 'incident',
            x: START + 6 * DAY,
            variant: 'error',
            label: 'Incident',
          },
        ]}
        xTickValues={[0, 2, 4, 6].map((index) => START + index * DAY)}
        formatXValue={formatDate}
      />
    </div>
  ),
};

export const SeriesStyles: Story = {
  name: 'Per-series styles and active markers',
  parameters: {
    docs: {
      description: {
        story:
          'Use per-series styling to distinguish averages, peaks, limits, or projections. `showActiveMarker={false}` keeps reference lines in the tooltip without drawing a crosshair marker.',
      },
    },
  },
  render: () => {
    const [activeX, setActiveX] = useState<number | undefined>();
    const styledSeries: readonly LineChartSeries[] = [
      {
        ...productionSeries,
        label: 'Average',
        strokeWidth: 2.5,
      },
      {
        id: 'peak',
        label: 'Peak',
        strokeWidth: 1.5,
        strokeDasharray: '5 4',
        opacity: 0.8,
        points: [910, 1_020, 980, 1_140, 1_260, 1_210, 1_390].map(
          (value, index) => ({
            x: START + index * DAY,
            y: value,
          })
        ),
      },
      {
        id: 'limit',
        label: 'Configured limit',
        color: 'var(--text-tertiary)',
        strokeWidth: 1.5,
        strokeDasharray: '2 4',
        opacity: 0.75,
        showActiveMarker: false,
        points: Array.from({ length: 7 }, (_, index) => ({
          x: START + index * DAY,
          y: 1_450,
        })),
      },
    ];

    return (
      <div className="mx-auto h-80 w-full max-w-3xl">
        <LineChart
          aria-label="Average, peak, and configured request limit"
          series={styledSeries}
          formatXValue={formatDate}
          activeX={activeX}
          onDatumPointerMove={(datum) => setActiveX(datum.x)}
          onDatumPointerOut={() => setActiveX(undefined)}
        />
      </div>
    );
  },
};

export const BandScaleWithBrushSelection: Story = {
  name: 'Band scale with controlled brush selection',
  parameters: {
    docs: {
      description: {
        story:
          'Band spacing gives every bucket equal room. Drag across the plot to update the controlled selection with the callbacks’ unsnapped `pointerX` values.',
      },
    },
  },
  render: () => {
    const [dragStart, setDragStart] = useState<number | null>(null);
    const [selectionRange, setSelectionRange] =
      useState<LineChartSelectionRange>({
        from: START + DAY,
        to: START + 3 * DAY,
      });

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-space-2">
        <div className="h-80 min-w-0">
          <LineChart
            aria-label="Production requests with a selected bucket range"
            showLegend={false}
            series={[productionSeries]}
            xScale="band"
            formatXValue={formatDate}
            selectionRange={selectionRange}
            onDatumPointerDown={(datum, event) => {
              if (event.button !== 0) return;
              setDragStart(datum.pointerX);
              setSelectionRange({
                from: datum.pointerX,
                to: datum.pointerX,
              });
            }}
            onDatumPointerMove={(datum, event) => {
              if (dragStart == null || event.buttons === 0) return;
              setSelectionRange({ from: dragStart, to: datum.pointerX });
            }}
            onDatumPointerUp={(datum) => {
              if (dragStart != null) {
                setSelectionRange({ from: dragStart, to: datum.pointerX });
              }
              setDragStart(null);
            }}
            onDatumPointerOut={() => setDragStart(null)}
          />
        </div>
        <Text variant="xs" color="secondary">
          Selected{' '}
          {formatDate(Math.min(selectionRange.from, selectionRange.to))}
          {' – '}
          {formatDate(Math.max(selectionRange.from, selectionRange.to))}
        </Text>
      </div>
    );
  },
};

export const StackedAreas: Story = {
  name: 'Stacked areas with consumer tooltip',
  args: { variant: 'stacked-area' },
  parameters: {
    docs: {
      description: {
        story:
          'Stacked areas show how series add up to a total. Switch `variant` to compare the same series as lines; legend selection, legend emphasis, and the crosshair work in both. Pointer callbacks report each series’ own value rather than its stacked height.',
      },
    },
  },
  render: ({ variant }) => {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
      () => new Set()
    );
    const [hovered, setHovered] = useState<LineChartInteractionDatum | null>(
      null
    );

    return (
      <div className="relative mx-auto h-80 w-full max-w-3xl">
        <LineChart
          aria-label="Requests by environment"
          variant={variant}
          series={requestSeries}
          xDomain={[START, START + 6 * DAY]}
          formatXValue={formatDate}
          grid={{ columns: false }}
          selectedIds={selectedIds}
          activeX={hovered?.x}
          onDatumPointerMove={setHovered}
          onDatumPointerOut={() => setHovered(null)}
          legendProps={{
            onItemClick: (item) =>
              setSelectedIds((current) => toggleId(current, item.id)),
          }}
        />
        {hovered != null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 p-space-2"
            style={{ left: hovered.xPosition }}
          >
            <ChartTooltip>
              <ChartTooltipHeader title={formatDate(hovered.x)} />
              <ChartTooltipBody>
                {hovered.points.map((point) => (
                  <ChartTooltipRow
                    key={point.seriesId}
                    label={point.seriesLabel}
                    markerColor={point.color}
                    value={
                      point.value == null
                        ? 'No data'
                        : numberFormatter.format(point.value)
                    }
                  />
                ))}
                <ChartTooltipRow
                  label="Total"
                  variant="total"
                  value={numberFormatter.format(
                    hovered.points.reduce(
                      (total, point) => total + (point.value ?? 0),
                      0
                    )
                  )}
                />
              </ChartTooltipBody>
            </ChartTooltip>
          </div>
        )}
      </div>
    );
  },
};

export const WithoutLegend: Story = {
  name: 'Without legend',
  render: () => (
    <div className="mx-auto h-64 w-full max-w-2xl">
      <LineChart
        aria-label="Production requests"
        showLegend={false}
        series={[productionSeries]}
        formatXValue={formatDate}
      />
    </div>
  ),
};

export const InChartCard: Story = {
  name: 'In ChartCard with consumer tooltip',
  parameters: {
    docs: {
      description: {
        story:
          'ChartCard clips its content, so render the tooltip in a portal with `useTooltipInPortal({ detectBounds: true, scroll: true })`. It then flips at the card edge, stays above neighboring cards with `zIndices.tooltip`, and never takes the hover from the chart. LineChart does not report the series under the pointer, so no row is highlighted. Requests add up, so the tooltip ends with a `variant="total"` row. Leave it out for latency, rates, and other series that do not add up.',
      },
    },
  },
  render: function InChartCardStory() {
    const { containerRef, TooltipInPortal } = useTooltipInPortal({
      detectBounds: true,
      scroll: true,
    });
    const [hovered, setHovered] = useState<LineChartInteractionDatum | null>(
      null
    );

    return (
      <div className="mx-auto w-full max-w-3xl">
        <ChartCard
          title="Requests by Environment"
          description="Last 7 days"
          className="h-96"
        >
          <div
            ref={containerRef}
            className="relative size-full min-h-0 min-w-0"
          >
            <LineChart
              aria-label="Requests by environment"
              series={requestSeries}
              formatXValue={formatDate}
              activeX={hovered?.x}
              onDatumPointerMove={setHovered}
              onDatumPointerOut={() => setHovered(null)}
            />
            {hovered != null && (
              <TooltipInPortal
                left={hovered.xPosition}
                top={TOOLTIP_TOP}
                style={TOOLTIP_STYLE}
              >
                <ChartTooltip>
                  <ChartTooltipHeader title={formatDate(hovered.x)} />
                  <ChartTooltipBody>
                    {hovered.points.map((point) => (
                      <ChartTooltipRow
                        key={point.seriesId}
                        label={point.seriesLabel}
                        markerColor={point.color}
                        value={
                          point.value == null
                            ? 'No data'
                            : numberFormatter.format(point.value)
                        }
                      />
                    ))}
                    <ChartTooltipRow
                      label="Total"
                      variant="total"
                      value={numberFormatter.format(
                        hovered.points.reduce(
                          (total, point) => total + (point.value ?? 0),
                          0
                        )
                      )}
                    />
                  </ChartTooltipBody>
                </ChartTooltip>
              </TooltipInPortal>
            )}
          </div>
        </ChartCard>
      </div>
    );
  },
};
