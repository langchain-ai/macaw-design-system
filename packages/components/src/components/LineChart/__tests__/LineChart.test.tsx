import { useRef, type ReactNode } from 'react';

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from 'vitest';

import type * as VisxText from '@visx/text';

import {
  render as renderWithProviders,
  screen,
  within,
} from '../../../test-utils';
import { formatMetricDate, formatMetricTime } from '../../MetricChart';
import { Text } from '../../Text';
import {
  LineChart,
  type LineChartInteractionDatum,
  type LineChartProps,
  type LineChartSeries,
} from '../LineChart';

const resizeObserverDimensions = vi.hoisted(() => ({
  width: 640,
  height: 320,
}));

vi.mock('@mantine/hooks', () => ({
  useMediaQuery: () => false,
  useResizeObserver: () => [
    useRef<HTMLDivElement>(null),
    resizeObserverDimensions,
  ],
}));

vi.mock('@visx/text', async (importOriginal) => ({
  ...(await importOriginal<typeof VisxText>()),
  getStringWidth: (text: string) => text.length * 7,
}));

const render = (ui: ReactNode) => renderWithProviders(ui);

const series: readonly LineChartSeries[] = [
  {
    id: 'requests',
    label: 'Requests',
    points: [
      { x: 20, y: 9 },
      { x: 0, y: 5 },
      { x: 10, y: 7 },
    ],
  },
  {
    id: 'latency',
    label: 'Latency',
    points: [
      { x: 0, y: 8 },
      { x: 10, y: null },
      { x: 20, y: 12 },
    ],
  },
];

const legendHighlightSeries: readonly LineChartSeries[] = [
  {
    ...series[0],
    color: 'var(--chart-categorical-line-1)',
  },
  {
    ...series[1],
    color: 'var(--chart-categorical-line-2)',
  },
  {
    id: 'empty',
    label: 'No data',
    points: [{ x: 10, y: null }],
  },
];

const isSvgTextElement = (element: Element): element is SVGTextElement =>
  element.namespaceURI === 'http://www.w3.org/2000/svg' &&
  element.localName === 'text';

const getSvgTextElement = (element: Element): SVGTextElement | null => {
  let candidate: Element | null = element;
  while (candidate != null && !isSvgTextElement(candidate)) {
    candidate = candidate.parentElement;
  }
  return candidate != null && isSvgTextElement(candidate) ? candidate : null;
};

const getAbsoluteX = (element: SVGTextElement) => {
  let x = Number(element.getAttribute('x') ?? 0);
  let ancestor = element.parentElement;
  while (ancestor != null) {
    const translateX = ancestor
      .getAttribute('transform')
      ?.match(/translate\(([-\d.]+)/)?.[1];
    if (translateX != null) x += Number(translateX);
    ancestor = ancestor.parentElement;
  }
  return x;
};

describe('LineChart', () => {
  const originalGetBBox = Object.getOwnPropertyDescriptor(
    SVGElement.prototype,
    'getBBox'
  );
  beforeAll(() => {
    // jsdom has no SVG text geometry; supply deterministic rendered bounds.
    Object.defineProperty(SVGElement.prototype, 'getBBox', {
      configurable: true,
      value(this: SVGElement) {
        const width = (this.textContent?.length ?? 0) * 7;
        return {
          x: Number(this.getAttribute('x')) - width / 2,
          y: 0,
          width,
          height: 12,
        };
      },
    });
  });
  afterAll(() => {
    if (originalGetBBox)
      Object.defineProperty(SVGElement.prototype, 'getBBox', originalGetBBox);
    else Reflect.deleteProperty(SVGElement.prototype, 'getBBox');
  });
  it('requires a text accessible name', () => {
    expectTypeOf<LineChartProps['aria-label']>().toEqualTypeOf<string>();
  });

  beforeEach(() => {
    resizeObserverDimensions.width = 640;
    resizeObserverDimensions.height = 320;
  });

  it('renders accessible series and a derived legend', () => {
    render(
      <>
        <Text id="request-health-summary">
          Requests and latency over three time buckets
        </Text>
        <LineChart
          aria-label="Request health"
          aria-describedby="request-health-summary"
          series={series}
          legendProps={{ layout: 'list' }}
        />
      </>
    );

    expect(
      screen.getByRole('group', {
        name: 'Request health',
        queryFallbacks: true,
      })
    ).toBe(screen.getByRole('graphics-document', { name: 'Request health' }));
    expect(
      screen.getByRole('graphics-document', { name: 'Request health' })
    ).toHaveAttribute('aria-describedby', 'request-health-summary');
    expect(
      screen.getByRole('group', { name: 'Request health legend' })
    ).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'requests series' })
    ).toBeVisible();
    expect(screen.getByRole('group', { name: 'latency series' })).toBeVisible();
    expect(screen.getByText('Requests')).toBeVisible();
    expect(screen.getByText('Latency')).toBeVisible();
  });

  it('dims nonmatching series from built-in legend hover and focus', async () => {
    const requestsColor = 'var(--chart-categorical-line-1)';
    const latencyColor = 'var(--chart-categorical-line-2)';
    const { user } = render(
      <LineChart
        aria-label="Legend emphasis"
        series={legendHighlightSeries}
        xDomain={[0, 20]}
        legendProps={{ layout: 'list' }}
        activeX={20}
        showPoints
        shouldAnimate={false}
      />
    );
    const legend = screen.getByRole('group', {
      name: 'Legend emphasis legend',
    });
    const requestsLegendItem = within(legend).getByRole('group', {
      name: 'Requests',
    });
    const emptyLegendItem = within(legend).getByRole('group', {
      name: 'No data',
    });
    const chart = screen.getByRole('graphics-document', {
      name: 'Legend emphasis',
    });
    const getSeriesMarks = (name: string, color: string) => {
      const seriesGroup = screen.getByRole('group', { name });
      const line = seriesGroup.getElementsByTagName('path')[0];
      if (line == null) throw new Error(`Expected ${name} to render a line`);
      return [
        line,
        ...Array.from(chart.getElementsByTagName('circle')).filter(
          (circle) => circle.getAttribute('fill') === color
        ),
      ];
    };
    const requestsMarks = getSeriesMarks('requests series', requestsColor);
    const latencyMarks = getSeriesMarks('latency series', latencyColor);
    const expectOpacity = (marks: readonly Element[], opacity: string) => {
      for (const mark of marks)
        expect(mark).toHaveAttribute('opacity', opacity);
    };

    expect(requestsMarks.length).toBeGreaterThan(1);
    expect(latencyMarks.length).toBeGreaterThan(1);

    await user.hover(requestsLegendItem);
    expectOpacity(requestsMarks, '1');
    expectOpacity(latencyMarks, '0.45');

    await user.unhover(requestsLegendItem);
    expectOpacity(requestsMarks, '1');
    expectOpacity(latencyMarks, '1');

    await user.hover(emptyLegendItem);
    expectOpacity(requestsMarks, '1');
    expectOpacity(latencyMarks, '1');
  });

  it('uses the kebab-case series aria-label as its accessible name', () => {
    render(
      <LineChart
        aria-label="Request chart"
        showLegend={false}
        series={[
          {
            id: 'requests',
            label: 'Requests',
            'aria-label': 'Request volume',
            points: [{ x: 0, y: 5 }],
          },
        ]}
      />
    );

    expect(
      screen.getByRole('group', { name: 'Request volume series' })
    ).toBeVisible();
  });

  it('uses controlled selection for legend state and series visibility', () => {
    render(
      <LineChart
        aria-label="Selected request health"
        series={series}
        selectedIds={new Set(['requests'])}
        legendProps={{ layout: 'list', onItemClick: vi.fn() }}
      />
    );

    expect(screen.getByRole('button', { name: 'Requests' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Latency' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(
      screen.getByRole('group', { name: 'requests series' })
    ).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'latency series' })
    ).not.toBeInTheDocument();
  });

  it('leaves excluded series out, whatever the selection', () => {
    render(
      <LineChart
        aria-label="Excluded request health"
        series={series}
        selectedIds={new Set(['requests', 'latency'])}
        excludedIds={new Set(['latency'])}
        legendProps={{
          layout: 'list',
          itemClickAction: 'exclude',
          onItemClick: vi.fn(),
        }}
      />
    );

    expect(
      screen.getByRole('group', { name: 'requests series' })
    ).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'latency series' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Latency/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('renders multiple labeled and formatted y axes with label tooltips', async () => {
    const { user } = render(
      <LineChart
        aria-label="Request metrics"
        showLegend={false}
        series={[
          { ...series[0], yAxisId: 'count' },
          { ...series[1], yAxisId: 'duration' },
        ]}
        yAxes={[
          {
            id: 'count',
            label: 'Requests',
            formatValue: (value) => `${value} req`,
          },
          {
            id: 'duration',
            label: 'Latency (ms)',
            formatValue: (value) => `${value} ms`,
          },
        ]}
      />
    );

    expect(screen.getByText('Requests')).toBeVisible();
    expect(screen.getByText('Latency (ms)')).toBeVisible();
    expect(screen.getAllByText(/req$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ms$/).length).toBeGreaterThan(0);

    await user.hover(screen.getByText('Latency (ms)'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Latency (ms)'
    );
  });

  it('reserves measured gutters for wide value-axis tick labels', () => {
    render(
      <LineChart
        aria-label="Wide line-chart axes"
        showLegend={false}
        series={[
          { ...series[0], yAxisId: 'primary' },
          { ...series[1], yAxisId: 'secondary' },
        ]}
        yAxes={[
          {
            id: 'primary',
            tickValues: [1],
            formatValue: () => 'Primary $123,456.78',
          },
          {
            id: 'secondary',
            tickValues: [1],
            formatValue: () => 'Secondary $123,456.78',
          },
        ]}
      />
    );

    const primaryTick = getSvgTextElement(
      screen.getByText('Primary $123,456.78')
    );
    const secondaryTick = getSvgTextElement(
      screen.getByText('Secondary $123,456.78')
    );
    if (primaryTick == null || secondaryTick == null) {
      throw new Error('Expected wide value-axis ticks to render');
    }
    const svgWidth = Number(
      screen
        .getByRole('graphics-document', { name: 'Wide line-chart axes' })
        .getAttribute('width')
    );

    expect(
      getAbsoluteX(primaryTick) - 'Primary $123,456.78'.length * 7
    ).toBeGreaterThanOrEqual(0);
    expect(
      getAbsoluteX(secondaryTick) + 'Secondary $123,456.78'.length * 7
    ).toBeLessThanOrEqual(svgWidth);
  });

  it.each(['band', 'linear'] as const)(
    'fits centered %s time labels and releases the space for shorter labels',
    (xScale) => {
      resizeObserverDimensions.width = 200;
      const points = Array.from({ length: 145 }, (_, x) => ({ x, y: x % 10 }));
      const chart = (lastLabel: string) => (
        <LineChart
          aria-label="Dense time buckets"
          series={[{ id: 'requests', label: 'Requests', points }]}
          xScale={xScale}
          xTickValues={[0, 72, 144]}
          formatXValue={(x) => (x === 144 ? lastLabel : `${x}`)}
          showLegend={false}
          shouldAnimate={false}
        />
      );
      const { rerender } = render(chart('X'));
      const line = screen
        .getByRole('group', { name: 'requests series' })
        .getElementsByTagName('path')[0];
      if (line == null) throw new Error('Expected a rendered series');
      const originalPath = line.getAttribute('d');

      rerender(chart('11:59 PM'));
      const label = getSvgTextElement(screen.getByText('11:59 PM'));
      if (label == null) throw new Error('Expected the final time label');
      const x = getAbsoluteX(label);
      const labelWidth = '11:59 PM'.length * 7;
      expect(label).toHaveAttribute('text-anchor', 'middle');
      const right = x + labelWidth / 2;
      expect(right).toBeLessThanOrEqual(200);
      expect(right - labelWidth).toBeGreaterThanOrEqual(0);
      expect(200 - right).toBeLessThan(1);
      rerender(chart('X'));
      expect(line).toHaveAttribute('d', originalPath);

      // An impossible label must not collapse the plot or prevent recovery.
      rerender(chart('A'.repeat(100)));
      expect(line).toHaveAttribute('d', originalPath);
      resizeObserverDimensions.width = 80;
      rerender(chart('11:59 PM'));
      resizeObserverDimensions.width = 200;
      rerender(chart('X'));
      expect(
        screen
          .getByRole('group', { name: 'requests series' })
          .getElementsByTagName('path')[0]
      ).toHaveAttribute('d', originalPath);
    }
  );

  it('keeps a single time tick centered', () => {
    render(
      <LineChart
        aria-label="One bucket"
        series={[
          { id: 'requests', label: 'Requests', points: [{ x: 1, y: 2 }] },
        ]}
        xScale="band"
        formatXValue={() => 'Noon'}
      />
    );
    const label = getSvgTextElement(screen.getByText('Noon'));
    expect(label).toHaveAttribute('text-anchor', 'middle');
  });

  it('keeps the accessible chart and legend while rendering is paused', () => {
    render(
      <LineChart
        aria-label="Paused chart"
        series={series}
        isRendering={false}
        legendProps={{ layout: 'list' }}
      />
    );

    expect(
      screen.getByRole('graphics-document', { name: 'Paused chart' })
    ).toBeVisible();
    expect(screen.getByText('Requests')).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'requests series' })
    ).not.toBeInTheDocument();
  });

  it('renders at the measured width in narrow containers', () => {
    resizeObserverDimensions.width = 200;

    render(
      <LineChart
        aria-label="Narrow responsive chart"
        showLegend={false}
        series={[series[0]]}
      />
    );

    expect(
      screen.getByRole('graphics-document', { name: 'Narrow responsive chart' })
    ).toHaveAttribute('width', '200');
  });

  it('keeps null-only and non-finite input accessible', () => {
    render(
      <LineChart
        aria-label="Empty metrics"
        showLegend={false}
        series={[
          {
            id: 'empty',
            label: 'Empty',
            points: [
              { x: 0, y: null },
              { x: Number.NaN, y: 4 },
              { x: 2, y: Number.POSITIVE_INFINITY },
            ],
          },
        ]}
      />
    );

    expect(
      screen.getByRole('graphics-document', { name: 'Empty metrics' })
    ).toBeVisible();
  });

  it('connects valid observations without rendering points for null values', () => {
    render(
      <LineChart
        aria-label="Connected null observations"
        showLegend={false}
        series={[
          {
            id: 'connected',
            label: 'Connected',
            points: [
              { x: 0, y: 2 },
              { x: 1, y: null },
              { x: 2, y: 8 },
            ],
          },
        ]}
      />
    );

    const renderedSeries = screen.getByRole('group', {
      name: 'connected series',
    });
    expect(renderedSeries.getElementsByTagName('path')).toHaveLength(1);
    expect(renderedSeries.getElementsByTagName('circle')).toHaveLength(0);
  });

  it('does not add point markers for isolated observations around gaps', () => {
    render(
      <LineChart
        aria-label="Disconnected null observations"
        connectNulls={false}
        showLegend={false}
        series={[
          {
            id: 'leading-and-trailing-gaps',
            label: 'Leading and trailing gaps',
            points: [
              { x: 0, y: null },
              { x: 1, y: 2 },
              { x: 2, y: 4 },
              { x: 3, y: null },
            ],
          },
          {
            id: 'isolated',
            label: 'Isolated',
            points: [
              { x: 0, y: null },
              { x: 1, y: 3 },
              { x: 2, y: null },
            ],
          },
          {
            id: 'separated',
            label: 'Separated',
            points: [
              { x: 0, y: 1 },
              { x: 1, y: null },
              { x: 2, y: 5 },
            ],
          },
        ]}
      />
    );

    const chart = screen.getByRole('graphics-document', {
      name: 'Disconnected null observations',
    });
    expect(chart.getElementsByTagName('circle')).toHaveLength(0);
    expect(
      screen
        .getByRole('group', { name: 'leading-and-trailing-gaps series' })
        .getElementsByTagName('path')
    ).toHaveLength(1);
    expect(
      screen
        .getByRole('group', { name: 'isolated series' })
        .getElementsByTagName('path')
    ).toHaveLength(1);
    expect(
      screen
        .getByRole('group', { name: 'separated series' })
        .getElementsByTagName('path')
    ).toHaveLength(2);
  });

  it('reports the nearest x bucket with visible values and semantic colors', async () => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const { user } = render(
      <LineChart
        aria-label="Interactive chart"
        showLegend={false}
        series={series}
        onDatumPointerMove={onDatumPointerMove}
      />
    );

    const chart = screen.getByRole('graphics-document', {
      name: 'Interactive chart',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords: { clientX: 348, clientY: 40 },
    });

    expect(onDatumPointerMove).toHaveBeenCalled();
    expect(onDatumPointerMove.mock.calls[0]?.[0]).toEqual({
      x: 10,
      pointerX: 10,
      xPosition: 348,
      points: [
        {
          seriesId: 'requests',
          seriesLabel: 'Requests',
          color: 'var(--chart-categorical-line-1)',
          value: 7,
        },
        {
          seriesId: 'latency',
          seriesLabel: 'Latency',
          color: 'var(--chart-categorical-line-2)',
          value: null,
        },
      ],
    });
  });

  it('reports the raw unsnapped x-domain value for consumer brushing', async () => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const { user } = render(
      <LineChart
        aria-label="Brushable chart"
        showLegend={false}
        xDomain={[0, 20]}
        series={[series[0]]}
        onDatumPointerMove={onDatumPointerMove}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Brushable chart',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords: { clientX: 206, clientY: 40 },
    });

    expect(onDatumPointerMove.mock.calls[0]?.[0].x).toBe(0);
    expect(onDatumPointerMove.mock.calls[0]?.[0].pointerX).toBeCloseTo(5);
  });

  it('supports evenly spaced band buckets', async () => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const { user } = render(
      <LineChart
        aria-label="Band bucket chart"
        showLegend={false}
        xScale="band"
        series={[
          {
            id: 'buckets',
            label: 'Buckets',
            points: [
              { x: 0, y: 1 },
              { x: 10, y: 2 },
              { x: 30, y: 3 },
            ],
          },
        ]}
        onDatumPointerMove={onDatumPointerMove}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Band bucket chart',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords: { clientX: 348, clientY: 40 },
    });

    expect(onDatumPointerMove.mock.calls[0]?.[0]).toMatchObject({
      x: 10,
      pointerX: 10,
      xPosition: 348,
    });
  });

  it('limits pointer interactions to the visible x domain', async () => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const { user } = render(
      <LineChart
        aria-label="Clipped interaction chart"
        showLegend={false}
        xDomain={[5, 9]}
        series={[
          {
            id: 'visible',
            label: 'Visible',
            points: [
              { x: 0, y: 1 },
              { x: 7, y: 2 },
              { x: 9.5, y: 3 },
            ],
          },
        ]}
        onDatumPointerMove={onDatumPointerMove}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Clipped interaction chart',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords: { clientX: 632, clientY: 40 },
    });

    expect(onDatumPointerMove.mock.calls[0]?.[0].x).toBe(7);
  });

  it('does not render band points outside the visible x domain', () => {
    render(
      <LineChart
        aria-label="Clipped band chart"
        activeX={0}
        grid={false}
        showLegend={false}
        showPoints
        xScale="band"
        xDomain={[5, 25]}
        yAxes={[
          {
            id: 'values',
            formatValue: (value) => `Y ${value}`,
          },
        ]}
        series={[
          {
            id: 'buckets',
            label: 'Buckets',
            yAxisId: 'values',
            points: [
              { x: 0, y: 100 },
              { x: 10, y: 2 },
              { x: 20, y: 3 },
              { x: 30, y: -100 },
            ],
          },
        ]}
      />
    );

    const renderedSeries = screen.getByRole('group', {
      name: 'buckets series',
    });
    const chart = screen.getByRole('graphics-document', {
      name: 'Clipped band chart',
    });
    expect(renderedSeries.getElementsByTagName('path')).toHaveLength(1);
    expect(chart.getElementsByTagName('circle')).toHaveLength(2);
    expect(chart.getElementsByTagName('line')).toHaveLength(0);
    expect(screen.getByText('Y 3')).toBeVisible();
    expect(screen.queryByText('Y 100')).not.toBeInTheDocument();
  });

  it('scales a linear y axis to the visible x domain', () => {
    render(
      <LineChart
        aria-label="Clipped linear chart"
        showLegend={false}
        xDomain={[10, 20]}
        yAxes={[
          {
            id: 'values',
            formatValue: (value) => `Y ${value}`,
          },
        ]}
        series={[
          {
            id: 'values',
            label: 'Values',
            yAxisId: 'values',
            points: [
              { x: 0, y: 100 },
              { x: 10, y: 2 },
              { x: 20, y: 3 },
              { x: 30, y: -100 },
            ],
          },
        ]}
      />
    );

    expect(screen.getByText('Y 3')).toBeVisible();
    expect(screen.queryByText('Y 100')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'values series' })).toBeVisible();
  });

  it.each([
    { clientX: 348, clientY: 319 },
    { clientX: 0, clientY: 100 },
  ])('clears interaction over an axis at %o', async (coords) => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const onDatumPointerOut = vi.fn();
    const { user } = render(
      <LineChart
        aria-label="Plot-bounded interaction chart"
        showLegend={false}
        series={series}
        onDatumPointerMove={onDatumPointerMove}
        onDatumPointerOut={onDatumPointerOut}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Plot-bounded interaction chart',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords,
    });

    expect(onDatumPointerMove).not.toHaveBeenCalled();
    expect(onDatumPointerOut).toHaveBeenCalledOnce();
  });

  it('only clamps gutter interaction during a drag started in the plot', async () => {
    const onDatumPointerDown = vi.fn();
    const onDatumPointerMove = vi.fn();
    const onDatumPointerUp = vi.fn();
    const onDatumPointerOut = vi.fn();
    const { user } = render(
      <LineChart
        aria-label="Range selection chart"
        showLegend={false}
        series={series}
        onDatumPointerDown={onDatumPointerDown}
        onDatumPointerMove={onDatumPointerMove}
        onDatumPointerUp={onDatumPointerUp}
        onDatumPointerOut={onDatumPointerOut}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Range selection chart',
    });
    const gutter = { clientX: 0, clientY: 100 };

    await user.pointer({ target: chart, keys: '[MouseLeft]', coords: gutter });
    expect(onDatumPointerDown).not.toHaveBeenCalled();
    expect(onDatumPointerUp).not.toHaveBeenCalled();

    await user.pointer([
      {
        target: chart,
        keys: '[MouseLeft>]',
        coords: { clientX: 300, clientY: 100 },
      },
      { target: chart, coords: gutter },
      { target: chart, keys: '[/MouseLeft]', coords: gutter },
    ]);
    expect(onDatumPointerDown).toHaveBeenCalledOnce();
    expect(onDatumPointerUp).toHaveBeenCalledOnce();
    onDatumPointerMove.mockClear();
    onDatumPointerOut.mockClear();

    await user.pointer({ target: chart, coords: { ...gutter, clientY: 110 } });
    expect(onDatumPointerMove).not.toHaveBeenCalled();
    expect(onDatumPointerOut).toHaveBeenCalledOnce();
  });

  it.each([
    { button: 'MouseRight', gutterX: 0 },
    { button: 'MouseRight', gutterX: 640 },
    { button: 'MouseMiddle', gutterX: 0 },
    { button: 'MouseMiddle', gutterX: 640 },
  ])(
    'clears gutter hover after a non-primary $button press at $gutterX',
    async ({ button, gutterX }) => {
      const onDatumPointerMove = vi.fn();
      const onDatumPointerOut = vi.fn();
      const { user } = render(
        <LineChart
          aria-label="Range selection chart"
          showLegend={false}
          series={series}
          onDatumPointerDown={vi.fn()}
          onDatumPointerMove={onDatumPointerMove}
          onDatumPointerOut={onDatumPointerOut}
        />
      );
      const chart = screen.getByRole('graphics-document', {
        name: 'Range selection chart',
      });
      await user.pointer({
        target: chart,
        keys: `[${button}>]`,
        coords: { clientX: 300, clientY: 100 },
      });
      await user.pointer({
        target: chart,
        coords: { clientX: 320, clientY: 100 },
      });
      expect(onDatumPointerMove).toHaveBeenCalled();
      onDatumPointerMove.mockClear();

      await user.pointer({
        target: chart,
        coords: { clientX: gutterX, clientY: 100 },
      });

      expect(onDatumPointerMove).not.toHaveBeenCalled();
      expect(onDatumPointerOut).toHaveBeenCalledOnce();
    }
  );

  it('omits a redundant legend for a single series by default', () => {
    render(
      <LineChart aria-label="Single request series" series={[series[0]]} />
    );

    expect(
      screen.queryByRole('group', { name: 'Single request series legend' })
    ).not.toBeInTheDocument();
  });

  it('aligns generated x-axis labels to actual data buckets', () => {
    render(
      <LineChart
        aria-label="Bucket-aligned chart"
        showLegend={false}
        series={[series[0]]}
        xTickCount={2}
        formatXValue={(value) => `Bucket ${value}`}
      />
    );

    expect(screen.getByText('Bucket 0')).toBeVisible();
    expect(screen.getByText('Bucket 20')).toBeVisible();
    expect(screen.queryByText('Bucket 10')).not.toBeInTheDocument();
  });

  it.each(['linear', 'band'] as const)(
    'keeps formatted x-axis labels within the SVG for %s spacing',
    (xScale) => {
      resizeObserverDimensions.width = 320;
      render(
        <LineChart
          aria-label="Date labels"
          series={[series[0]]}
          xScale={xScale}
          formatXValue={(value) => `November ${value + 1}, 2026`}
          shouldAnimate={false}
        />
      );

      for (const label of screen.getAllByText(/^November/)) {
        const text = getSvgTextElement(label);
        expect(text).not.toBeNull();
        if (text == null) continue;
        const center =
          getAbsoluteX(text) + Number(text.parentElement?.getAttribute('x'));
        const halfWidth = ((text.textContent?.length ?? 0) * 7) / 2;
        expect(center - halfWidth).toBeGreaterThanOrEqual(0);
        expect(center + halfWidth).toBeLessThanOrEqual(320);
      }
    }
  );

  it.each([
    {
      name: 'date',
      format: (value: number) =>
        formatMetricDate(value, {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
      labels: ['Jan 15', 'Jan 16'],
    },
    {
      name: 'time',
      format: (value: number) =>
        formatMetricTime(value, {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'UTC',
        }),
      labels: ['17:30', '18:45'],
    },
  ])(
    'renders custom $name fields in axis and selection labels',
    ({ format, labels }) => {
      const from = Date.UTC(2026, 0, 15, 17, 30);
      const to = Date.UTC(2026, 0, 16, 18, 45);
      render(
        <LineChart
          aria-label="Formatted timestamps"
          series={[
            {
              id: 'requests',
              label: 'Requests',
              points: [
                { x: from, y: 5 },
                { x: to, y: 7 },
              ],
            },
          ]}
          formatXValue={format}
          selectionRange={{ from, to }}
          shouldAnimate={false}
        />
      );

      const chart = screen.getByRole('graphics-document', {
        name: 'Formatted timestamps',
      });
      for (const label of labels)
        expect(within(chart).getByText(label)).toBeVisible();
      expect(
        screen.getByRole('group', {
          name: `Selected range from ${labels[0]} to ${labels[1]}`,
        })
      ).toBeVisible();
    }
  );

  it('renders fixed y ticks and an accessible controlled selection range', () => {
    render(
      <LineChart
        aria-label="Fixed-axis chart"
        showLegend={false}
        series={[{ ...series[0], yAxisId: 'requests' }]}
        formatXValue={(value) => `Bucket ${value}`}
        selectionRange={{ from: 0, to: 10 }}
        yAxes={[
          {
            id: 'requests',
            domain: [0, 12],
            tickValues: [0, 6, 12],
            formatValue: (value) => `Tick ${value}`,
          },
        ]}
      />
    );

    expect(screen.getByText('Tick 0')).toBeVisible();
    expect(screen.getByText('Tick 6')).toBeVisible();
    expect(screen.getByText('Tick 12')).toBeVisible();
    expect(
      screen.getByRole('group', {
        name: 'Selected range from Bucket 0 to Bucket 10',
      })
    ).toBeVisible();
  });

  it('draws a value on the domain edge with its whole stroke and marker', () => {
    render(
      <LineChart
        aria-label="Edge chart"
        showLegend={false}
        activeX={20}
        series={[series[0]]}
        yAxes={[{ id: 'requests', domain: [5, 9] }]}
      />
    );

    const marker = screen
      .getByRole('graphics-document', { name: 'Edge chart' })
      .getElementsByTagName('circle')[0];
    const clipId = screen
      .getByRole('group', { name: 'requests series' })
      .closest('g[clip-path]')
      ?.parentElement?.closest('g[clip-path]')
      ?.getAttribute('clip-path')
      ?.match(/url\(#(.+)\)/)?.[1];
    const clip = document
      .getElementById(clipId ?? '')
      ?.getElementsByTagName('rect')[0];
    const markerReach =
      Number(marker.getAttribute('r')) +
      Number(marker.getAttribute('stroke-width')) / 2;

    expect(Number(marker.getAttribute('cy'))).toBe(0);
    expect(Number(clip?.getAttribute('y'))).toBeLessThanOrEqual(-markerReach);
  });

  it('applies per-series line styles and active-marker visibility', () => {
    render(
      <LineChart
        aria-label="Styled metrics"
        showLegend={false}
        activeX={10}
        series={[
          {
            ...series[0],
            strokeWidth: 3,
            strokeDasharray: '5 4',
            opacity: 0.4,
          },
          {
            ...series[0],
            id: 'limit',
            label: 'Limit',
            showActiveMarker: false,
          },
        ]}
      />
    );

    const styledSeries = screen.getByRole('group', {
      name: 'requests series',
    });
    const styledLine = styledSeries.getElementsByTagName('path')[0];
    expect(styledLine).toHaveAttribute('stroke-width', '3');
    expect(styledLine).toHaveAttribute('stroke-dasharray', '5 4');
    expect(styledLine).toHaveAttribute('opacity', '0.4');
    expect(
      screen
        .getByRole('graphics-document', { name: 'Styled metrics' })
        .getElementsByTagName('circle')
    ).toHaveLength(1);
  });

  it('stacks series as fill-colored areas scaled to their total', async () => {
    const { user } = render(
      <LineChart
        aria-label="Stacked metrics"
        variant="stacked-area"
        series={[
          series[0],
          { ...series[1], color: 'var(--chart-categorical-line-5)' },
        ]}
        yAxes={[{ id: 'values', formatValue: (value) => `Y ${value}` }]}
        legendProps={{ layout: 'list' }}
        shouldAnimate={false}
      />
    );
    const getArea = (name: string) => {
      const area = screen
        .getByRole('group', { name })
        .getElementsByTagName('path')[0];
      if (area == null) throw new Error(`Expected ${name} to render an area`);
      return area;
    };
    const requestsArea = getArea('requests series');
    const latencyArea = getArea('latency series');

    expect(requestsArea).toHaveAttribute(
      'fill',
      'var(--chart-categorical-fill-1)'
    );
    expect(latencyArea).toHaveAttribute(
      'fill',
      'var(--chart-categorical-fill-5)'
    );
    // The tallest stack is 9 + 12; neither series alone reaches 20.
    expect(screen.getByText('Y 20')).toBeVisible();

    await user.hover(
      within(
        screen.getByRole('group', { name: 'Stacked metrics legend' })
      ).getByRole('group', {
        name: 'Requests',
      })
    );
    expect(requestsArea).toHaveAttribute('opacity', '1');
    expect(latencyArea).toHaveAttribute('opacity', '0.45');
  });

  it('draws cumulative totals as strokes without an area fill', () => {
    render(
      <LineChart
        aria-label="Stacked lines"
        variant="stacked-line"
        series={series}
        yAxes={[{ id: 'values', formatValue: (value) => `Y ${value}` }]}
        shouldAnimate={false}
      />
    );
    const upperLine = screen
      .getByRole('group', { name: 'latency series' })
      .querySelector('path');
    expect(upperLine).toHaveAttribute('fill', 'none');
    expect(upperLine).toHaveAttribute(
      'stroke',
      'var(--chart-categorical-line-2)'
    );
    expect(screen.getByText('Y 20')).toBeVisible();
  });

  it('reports and marks each series’ own value in a stacked chart', async () => {
    const onDatumPointerMove = vi.fn(
      (_datum: LineChartInteractionDatum) => undefined
    );
    const { user } = render(
      <LineChart
        aria-label="Stacked interaction"
        variant="stacked-area"
        showLegend={false}
        series={series}
        activeX={10}
        onDatumPointerMove={onDatumPointerMove}
      />
    );
    const chart = screen.getByRole('graphics-document', {
      name: 'Stacked interaction',
    });
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 640, height: 320 })
    );

    await user.pointer({
      target: chart,
      coords: { clientX: 348, clientY: 40 },
    });

    expect(onDatumPointerMove.mock.calls[0]?.[0]).toMatchObject({
      x: 10,
      points: [
        {
          seriesId: 'requests',
          color: 'var(--chart-categorical-fill-1)',
          value: 7,
        },
        {
          seriesId: 'latency',
          color: 'var(--chart-categorical-fill-2)',
          value: null,
        },
      ],
    });
    expect(chart.getElementsByTagName('circle')).toHaveLength(1);
  });

  const getMarkers = (chartName: string, stroke: string) =>
    Array.from(
      screen
        .getByRole('graphics-document', { name: chartName })
        .getElementsByTagName('line')
    ).filter((line) => line.getAttribute('stroke') === stroke);

  it('draws a dashed vertical marker at an x value', () => {
    render(
      <LineChart
        aria-label="Marked metrics"
        series={series}
        verticalMarkers={[{ id: 'deploy', x: 10 }]}
      />
    );

    const markers = getMarkers('Marked metrics', 'var(--border-strong)');
    expect(markers).toHaveLength(1);
    expect(markers[0].getAttribute('x1')).toBe(markers[0].getAttribute('x2'));
    expect(markers[0]).toHaveAttribute('stroke-dasharray');
  });

  it('draws an error marker in the error border color', () => {
    render(
      <LineChart
        aria-label="Incident metrics"
        series={series}
        verticalMarkers={[{ id: 'incident', x: 10, variant: 'error' }]}
      />
    );

    expect(
      getMarkers('Incident metrics', 'var(--border-error-strong)')
    ).toHaveLength(1);
  });

  it('labels a marker, flipping the label left at the right edge', () => {
    render(
      <LineChart
        aria-label="Labelled markers"
        series={series}
        verticalMarkers={[
          { id: 'deploy', x: 10, label: 'Deploy' },
          { id: 'rollback', x: 20, label: 'Rollback' },
        ]}
      />
    );

    const [deploy, rollback] = getMarkers(
      'Labelled markers',
      'var(--border-strong)'
    );
    const deployLabel = screen.getByText('Deploy');
    const rollbackLabel = screen.getByText('Rollback');

    expect(deployLabel).toHaveAttribute('text-anchor', 'start');
    expect(Number(deployLabel.getAttribute('x'))).toBeGreaterThan(
      Number(deploy.getAttribute('x1'))
    );
    expect(rollbackLabel).toHaveAttribute('text-anchor', 'end');
    expect(Number(rollbackLabel.getAttribute('x'))).toBeLessThan(
      Number(rollback.getAttribute('x1'))
    );
  });

  it('keeps a label right of the marker when it fits neither side', () => {
    const label = 'A label wider than the whole plot '.repeat(4);
    render(
      <LineChart
        aria-label="Long label"
        series={series}
        verticalMarkers={[{ id: 'start', x: 0, label }]}
      />
    );

    expect(screen.getByText(label.trim())).toHaveAttribute(
      'text-anchor',
      'start'
    );
  });

  it('drops a marker outside the drawn domain instead of clamping it', () => {
    render(
      <LineChart
        aria-label="Out of range markers"
        series={series}
        verticalMarkers={[
          { id: 'before', x: -500 },
          { id: 'after', x: 500 },
        ]}
      />
    );

    expect(
      getMarkers('Out of range markers', 'var(--border-strong)')
    ).toHaveLength(0);
  });

  // A band scale extrapolates past its first bucket, which sits inside the
  // plot, so a marker just before the domain would otherwise still draw.
  it('drops a marker just outside the domain of a band scale', () => {
    render(
      <LineChart
        aria-label="Band markers"
        series={series}
        xScale="band"
        xDomain={[0, 20]}
        verticalMarkers={[
          { id: 'before', x: -1 },
          { id: 'inside', x: 10 },
        ]}
      />
    );

    expect(getMarkers('Band markers', 'var(--border-strong)')).toHaveLength(1);
  });
});
