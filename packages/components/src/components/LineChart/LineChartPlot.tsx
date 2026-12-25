import { useId, useRef, type AriaAttributes, type PointerEvent } from 'react';

import { animated, useReducedMotion, useSpring } from '@react-spring/web';
import { AxisBottom, AxisLeft, AxisRight } from '@visx/axis';
import { curveLinear } from '@visx/curve';
import { GridColumns, GridRows } from '@visx/grid';
import { Group } from '@visx/group';
import type { scaleBand, scaleLinear } from '@visx/scale';
import { Area, LinePath } from '@visx/shape';
import { getStringWidth } from '@visx/text';

import {
  getChartAxisLabelOffset,
  getSecondaryChartAxisOffset,
} from '../../utils/chartAxisLayout';
import {
  CHART_DIMMED_OPACITY,
  CHART_DASHED_STROKE_DASHARRAY,
  CHART_TICK_FONT_SIZE,
  CHART_VALUE_AXIS_TICK_LENGTH,
} from '../../utils/chartConstants';
import {
  getChartTickValues,
  getNearestChartValue,
} from '../../utils/chartValues';
import { cn } from '../../utils/cn';
import { Tooltip } from '../Tooltip';
import {
  LINE_CHART_DEFAULT_TICK_COUNT,
  LINE_CHART_EDGE_OVERFLOW,
} from './constants';
import type {
  LineChartDisplayAxis,
  LineChartDisplaySeries,
  LineChartInteractionDatum,
  LineChartSelectionRange,
  LineChartStackedSeries,
  LineChartVariant,
  LineChartVerticalMarker,
  LineChartYBand,
} from './LineChart.types';
import { getLineSegments, getSelectionBounds } from './LineChart.utils';
import { LineChartVerticalMarkers } from './LineChartVerticalMarkers';

const defaultFormatValue = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
}).format;

const getInteractionDatum = (
  nearestX: number,
  series: readonly LineChartDisplaySeries[],
  xPosition: number,
  pointerX: number
): LineChartInteractionDatum => ({
  x: nearestX,
  pointerX,
  xPosition,
  points: series.map((item) => ({
    seriesId: item.id,
    seriesLabel: item.label,
    color: item.color,
    value: item.points.find((point) => point.x === nearestX)?.y ?? null,
  })),
});

type LineChartPlotProps = {
  width: number;
  height: number;
  innerWidth: number;
  innerHeight: number;
  chartMargin: { top: number; right: number; bottom: number; left: number };
  xScale:
    | ReturnType<typeof scaleLinear<number>>
    | ReturnType<typeof scaleBand<number>>;
  getXPosition: (value: number) => number;
  getXValue: (position: number) => number;
  getXRangePosition: (value: number) => number;
  uniqueXValues: readonly number[];
  axes: readonly LineChartDisplayAxis[];
  series: readonly LineChartDisplaySeries[];
  stackedSeries?: readonly LineChartStackedSeries[];
  variant: LineChartVariant;
  formatXValue: (value: number) => string;
  xTickCount?: number;
  xTickValues?: readonly number[];
  showPoints: boolean;
  connectNulls: boolean;
  showGridRows: boolean;
  showGridColumns: boolean;
  activeX?: number;
  activeLegendItemId?: string | null;
  selectionRange?: LineChartSelectionRange;
  yBands: readonly LineChartYBand[];
  verticalMarkers: readonly LineChartVerticalMarker[];
  shouldAnimate: boolean;
  isRendering: boolean;
  'aria-describedby'?: AriaAttributes['aria-describedby'];
  'aria-label': string;
  onDatumPointerDown?: (
    datum: LineChartInteractionDatum,
    event: PointerEvent<SVGSVGElement>
  ) => void;
  onDatumPointerMove?: (
    datum: LineChartInteractionDatum,
    event: PointerEvent<SVGSVGElement>
  ) => void;
  onDatumPointerOut?: () => void;
  onDatumPointerUp?: (
    datum: LineChartInteractionDatum,
    event: PointerEvent<SVGSVGElement>
  ) => void;
};

export const LineChartPlot = ({
  width,
  height,
  innerWidth,
  innerHeight,
  chartMargin,
  xScale,
  getXPosition,
  getXValue,
  getXRangePosition,
  uniqueXValues,
  axes,
  series,
  stackedSeries,
  variant,
  formatXValue,
  xTickCount,
  xTickValues,
  showPoints,
  connectNulls,
  showGridRows,
  showGridColumns,
  activeX,
  activeLegendItemId,
  selectionRange,
  yBands,
  verticalMarkers,
  shouldAnimate,
  isRendering,
  onDatumPointerDown,
  onDatumPointerMove,
  onDatumPointerOut,
  onDatumPointerUp,
  ...ariaProps
}: LineChartPlotProps) => {
  const activePointerId = useRef<number | null>(null);
  const clipPathId = `line-chart-${useId().replace(/:/g, '')}`;
  const seriesClipPathId = `${clipPathId}-series`;
  const revealClipPathId = `${clipPathId}-reveal`;
  const axisById = new Map(axes.map((axis) => [axis.id, axis]));
  const primaryAxis = axes[0];
  const hasPointerInteraction =
    onDatumPointerDown != null ||
    onDatumPointerMove != null ||
    onDatumPointerUp != null;
  const resolvedXTickCount = xTickCount ?? (width < 480 ? 3 : 5);
  const resolvedXTickValues =
    xTickValues == null
      ? getChartTickValues(uniqueXValues, resolvedXTickCount)
      : Array.from(xTickValues);
  const activeXPosition = activeX == null ? null : getXPosition(activeX);
  const hasActiveX =
    activeXPosition != null &&
    activeXPosition >= 0 &&
    activeXPosition <= innerWidth;
  const canRender = isRendering && innerWidth > 0 && innerHeight > 0;
  const isReducedMotion = (useReducedMotion() ?? false) || !shouldAnimate;
  const hasRenderedSeries = canRender && series.length > 0;
  const getSeriesOpacity = (item: LineChartDisplaySeries) =>
    item.opacity *
    (activeLegendItemId != null && activeLegendItemId !== item.id
      ? CHART_DIMMED_OPACITY
      : 1);
  // Points and crosshair markers sit on the top edge of each stacked band.
  const markSeries: readonly LineChartDisplaySeries[] =
    stackedSeries?.map((item) => ({
      ...item,
      points: item.points.map(({ x, y, y1 }) => ({
        x,
        y: y == null ? null : y1,
      })),
    })) ?? series;
  const lineSeries =
    variant === 'stacked-line' && stackedSeries != null
      ? stackedSeries.map((item) => ({
          ...item,
          points: item.points.map(({ x, y1 }) => ({ x, y: y1 })),
        }))
      : series;
  const visibleSeriesKey = JSON.stringify(series.map((item) => item.id));
  const [animation] = useSpring(
    () => ({
      from: { progress: 0 },
      to: { progress: hasRenderedSeries ? 1 : 0 },
      reset: true,
      immediate: isReducedMotion,
    }),
    [visibleSeriesKey, hasRenderedSeries, isReducedMotion]
  );

  const getDatumFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    if (uniqueXValues.length === 0 || innerWidth === 0) return null;
    const bounds = event.currentTarget.getBoundingClientRect();
    const rawX = event.clientX - bounds.left - chartMargin.left;
    // Keep an in-progress range selection at its endpoint through the gutter.
    const plotX =
      activePointerId.current === event.pointerId
        ? Math.max(0, Math.min(innerWidth, rawX))
        : rawX;
    const plotY = event.clientY - bounds.top - chartMargin.top;
    if (plotX < 0 || plotX > innerWidth || plotY < 0 || plotY > innerHeight)
      return null;
    const pointerX = getXValue(plotX);
    const nearestX = getNearestChartValue(uniqueXValues, plotX, getXPosition);
    if (nearestX == null) return null;
    return getInteractionDatum(
      nearestX,
      series,
      chartMargin.left + getXPosition(nearestX),
      pointerX
    );
  };

  const selectionStartX =
    selectionRange == null ? null : getXRangePosition(selectionRange.from);
  const selectionEndX =
    selectionRange == null ? null : getXRangePosition(selectionRange.to);
  const selectionBounds = getSelectionBounds(
    selectionStartX,
    selectionEndX,
    innerWidth
  );
  const handlePointerExit = () => {
    activePointerId.current = null;
    onDatumPointerOut?.();
  };
  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const datum = getDatumFromPointer(event);
    if (datum == null) handlePointerExit();
    else onDatumPointerMove?.(datum, event);
  };
  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const datum = getDatumFromPointer(event);
    if (datum == null || onDatumPointerDown == null) return;
    if (event.button === 0) activePointerId.current = event.pointerId;
    onDatumPointerDown(datum, event);
  };
  const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
    const datum = getDatumFromPointer(event);
    if (datum == null) return handlePointerExit();
    activePointerId.current = null;
    onDatumPointerUp?.(datum, event);
  };

  return (
    <svg
      width={width}
      height={height}
      role="graphics-document group"
      {...ariaProps}
      focusable="false"
      className={cn(
        'block size-full',
        hasPointerInteraction && 'cursor-crosshair'
      )}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerExit}
      onPointerCancel={handlePointerExit}
      onPointerUp={handlePointerUp}
    >
      {canRender && (
        <Group left={chartMargin.left} top={chartMargin.top}>
          <defs>
            <clipPath id={clipPathId}>
              <rect width={innerWidth} height={innerHeight} />
            </clipPath>
            <clipPath id={seriesClipPathId}>
              <rect
                y={-LINE_CHART_EDGE_OVERFLOW}
                width={innerWidth}
                height={innerHeight + LINE_CHART_EDGE_OVERFLOW * 2}
              />
            </clipPath>
            <clipPath id={revealClipPathId}>
              <animated.rect
                y={-LINE_CHART_EDGE_OVERFLOW}
                width={animation.progress.to(
                  (progress) => progress * innerWidth
                )}
                height={innerHeight + LINE_CHART_EDGE_OVERFLOW * 2}
              />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipPathId})`}>
            {yBands.map((band) => {
              const axis =
                band.yAxisId == null ? primaryAxis : axisById.get(band.yAxisId);
              if (axis == null) return null;
              const domain = axis.scale.domain();
              const from = band.from ?? domain[0];
              const to = band.to ?? domain.at(-1);
              if (from == null || to == null) return null;
              const fromY = axis.scale(from);
              const toY = axis.scale(to);
              const isSemanticColor =
                band.color === 'warning' ||
                band.color === 'error' ||
                band.color === 'success';
              return (
                <rect
                  key={band.id}
                  width={innerWidth}
                  height={Math.abs(toY - fromY)}
                  y={Math.min(fromY, toY)}
                  fill={
                    isSemanticColor ? `var(--bg-${band.color})` : band.color
                  }
                  fillOpacity={band.opacity ?? (isSemanticColor ? 1 : 0.12)}
                />
              );
            })}
          </g>
          {showGridRows && primaryAxis != null && (
            <GridRows
              scale={primaryAxis.scale}
              width={innerWidth}
              numTicks={primaryAxis.tickCount ?? LINE_CHART_DEFAULT_TICK_COUNT}
              tickValues={
                primaryAxis.tickValues == null
                  ? undefined
                  : Array.from(primaryAxis.tickValues)
              }
              stroke="var(--border-subtle)"
              strokeDasharray={CHART_DASHED_STROKE_DASHARRAY}
            />
          )}
          {showGridColumns && (
            <GridColumns
              scale={xScale}
              height={innerHeight}
              numTicks={resolvedXTickCount}
              tickValues={resolvedXTickValues}
              stroke="var(--border-subtle)"
              strokeDasharray={CHART_DASHED_STROKE_DASHARRAY}
            />
          )}
          <LineChartVerticalMarkers
            verticalMarkers={verticalMarkers}
            innerWidth={innerWidth}
            innerHeight={innerHeight}
            getXPosition={getXPosition}
          />
          <AxisBottom
            scale={xScale}
            top={innerHeight}
            numTicks={resolvedXTickCount}
            tickValues={resolvedXTickValues}
            hideAxisLine
            hideTicks
            tickFormat={(value) => formatXValue(value.valueOf())}
            tickLabelProps={(value) => {
              const x = chartMargin.left + getXPosition(value.valueOf());
              const labelWidth = Math.ceil(
                getStringWidth(formatXValue(value.valueOf()), {
                  fontSize: `${CHART_TICK_FONT_SIZE}px`,
                  fontFamily: 'Inter',
                }) ?? 0
              );
              return {
                fill: 'var(--text-tertiary)',
                fontSize: CHART_TICK_FONT_SIZE,
                textAnchor: 'middle',
                dx: Math.max(
                  labelWidth / 2 - x,
                  Math.min(0, width - x - labelWidth / 2)
                ),
                dy: '0.5em',
              };
            }}
          />
          {axes.map((axis, index) => {
            const tickFormat = (value: { valueOf(): number }) =>
              (axis.formatValue ?? defaultFormatValue)(value.valueOf());
            const textAnchor: 'end' | 'start' = index === 0 ? 'end' : 'start';
            const tickValues =
              axis.tickValues == null ? undefined : Array.from(axis.tickValues);
            const axisProps = {
              scale: axis.scale,
              numTicks: axis.tickCount ?? LINE_CHART_DEFAULT_TICK_COUNT,
              tickValues,
              tickLength: CHART_VALUE_AXIS_TICK_LENGTH,
              hideAxisLine: true,
              hideTicks: true,
              tickFormat,
              tickLabelProps: {
                fill: 'var(--text-tertiary)',
                fontSize: CHART_TICK_FONT_SIZE,
                textAnchor,
                dx: index === 0 ? '-0.25em' : '0.25em',
                dy: '0.25em',
              },
            };
            return index === 0 ? (
              <AxisLeft key={axis.id} {...axisProps} />
            ) : (
              <AxisRight
                key={axis.id}
                {...axisProps}
                left={innerWidth + getSecondaryChartAxisOffset(axes, index)}
              />
            );
          })}
          <g clipPath={`url(#${seriesClipPathId})`}>
            <g clipPath={`url(#${revealClipPathId})`}>
              {variant !== 'stacked-area' || stackedSeries == null
                ? lineSeries.map((item) => {
                    const axis = axisById.get(item.yAxisId);
                    if (axis == null) return null;
                    return (
                      <g
                        key={item.id}
                        role="group"
                        aria-label={`${item['aria-label'] ?? item.id} series`}
                      >
                        {getLineSegments(item.points, connectNulls).map(
                          (segment, index) => (
                            <LinePath
                              key={index}
                              data={segment}
                              curve={curveLinear}
                              fill="none"
                              stroke={item.color}
                              strokeWidth={item.strokeWidth}
                              strokeDasharray={item.strokeDasharray}
                              opacity={getSeriesOpacity(item)}
                              className="transition-opacity duration-fast motion-reduce:transition-none"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              x={(point) => getXPosition(point.x)}
                              y={(point) => axis.scale(point.y ?? 0)}
                            />
                          )
                        )}
                      </g>
                    );
                  })
                : stackedSeries.map((item) => {
                    const axis = axisById.get(item.yAxisId);
                    if (axis == null) return null;
                    return (
                      <g
                        key={item.id}
                        role="group"
                        aria-label={`${item['aria-label'] ?? item.id} series`}
                      >
                        <Area
                          data={Array.from(item.points)}
                          curve={curveLinear}
                          fill={item.color}
                          opacity={getSeriesOpacity(item)}
                          className="transition-opacity duration-fast motion-reduce:transition-none"
                          x={(point) => getXPosition(point.x)}
                          y0={(point) => axis.scale(point.y0)}
                          y1={(point) => axis.scale(point.y1)}
                        />
                      </g>
                    );
                  })}
              {showPoints &&
                markSeries.flatMap((item) => {
                  const axis = axisById.get(item.yAxisId);
                  if (axis == null) return [];
                  return item.points.flatMap((point, pointIndex) =>
                    point.y == null
                      ? []
                      : [
                          <circle
                            key={`${item.id}-${point.x}-${pointIndex}`}
                            cx={getXPosition(point.x)}
                            cy={axis.scale(point.y)}
                            r={2.5}
                            fill={item.color}
                            opacity={getSeriesOpacity(item)}
                            className="transition-opacity duration-fast motion-reduce:transition-none"
                          />,
                        ]
                  );
                })}
            </g>
            {selectionBounds != null && (
              <g
                role="group"
                aria-label={`Selected range from ${formatXValue(
                  Math.min(selectionRange?.from ?? 0, selectionRange?.to ?? 0)
                )} to ${formatXValue(
                  Math.max(selectionRange?.from ?? 0, selectionRange?.to ?? 0)
                )}`}
              >
                <rect
                  aria-hidden="true"
                  x={selectionBounds.x}
                  y={0}
                  width={selectionBounds.width}
                  height={innerHeight}
                  fill="var(--bg-brand)"
                  fillOpacity={0.1}
                  stroke="var(--border-brand)"
                  pointerEvents="none"
                />
              </g>
            )}
            {hasActiveX && (
              <>
                <line
                  x1={activeXPosition}
                  x2={activeXPosition}
                  y1={0}
                  y2={innerHeight}
                  stroke="currentColor"
                  strokeWidth={1}
                  strokeDasharray={CHART_DASHED_STROKE_DASHARRAY}
                  className="text-quaternary"
                />
                {markSeries.flatMap((item) => {
                  if (!item.showActiveMarker) return [];
                  const axis = axisById.get(item.yAxisId);
                  const point = item.points.find(
                    (candidate) => candidate.x === activeX
                  );
                  if (axis == null || point?.y == null) return [];
                  return [
                    <circle
                      key={`active-${item.id}`}
                      cx={activeXPosition}
                      cy={axis.scale(point.y)}
                      r={3}
                      fill={item.color}
                      opacity={getSeriesOpacity(item)}
                      className="transition-opacity duration-fast motion-reduce:transition-none"
                      stroke="var(--bg-surface-level-1)"
                      strokeWidth={1.5}
                    />,
                  ];
                })}
              </>
            )}
          </g>
          {hasPointerInteraction && (
            <rect width={innerWidth} height={innerHeight} fill="transparent" />
          )}
        </Group>
      )}
      {canRender &&
        axes.map((axis, index) => {
          if (axis.label == null) return null;
          const x =
            index === 0
              ? chartMargin.left - getChartAxisLabelOffset(axis.thickness)
              : chartMargin.left +
                innerWidth +
                getSecondaryChartAxisOffset(axes, index) +
                getChartAxisLabelOffset(axis.thickness);
          const y = chartMargin.top + innerHeight / 2;
          return (
            <Tooltip title={axis.label} key={axis.id}>
              <text
                x={x}
                y={y}
                fill="var(--text-quaternary)"
                fontSize={CHART_TICK_FONT_SIZE}
                fontWeight={500}
                textAnchor="middle"
                transform={`rotate(-90, ${x}, ${y})`}
              >
                {axis.label}
              </text>
            </Tooltip>
          );
        })}
    </svg>
  );
};
