import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { chartDomain } from '../lib/progress';

export interface ChartPoint {
  label: string;
  value: number;
}

interface ProgressChartProps {
  points: readonly ChartPoint[];
  formatValue: (value: number) => string;
  height?: number;
}

const LEFT = 52;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 24;
const COLOR = '#1a73e8';

/** A simple line chart: one value per point, labels for the first and last point. */
export default function ProgressChart({ points, formatValue, height = 200 }: ProgressChartProps) {
  const [width, setWidth] = useState(0);
  const { min, max } = chartDomain(points.map((p) => p.value));

  const plotWidth = Math.max(0, width - LEFT - RIGHT);
  const plotHeight = height - TOP - BOTTOM;
  const x = (index: number) =>
    LEFT + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const y = (value: number) => TOP + (1 - (value - min) / (max - min)) * plotHeight;

  const ticks = [max, (min + max) / 2, min];
  const coords = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');

  return (
    <View
      style={[styles.container, { height }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={
        points.length > 0
          ? `Chart from ${formatValue(points[0].value)} on ${points[0].label} to ${formatValue(
              points[points.length - 1].value,
            )} on ${points[points.length - 1].label}`
          : 'Empty chart'
      }
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          {ticks.map((tick, i) => (
            <Line
              key={`grid-${i}`}
              x1={LEFT}
              x2={width - RIGHT}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#e0e0e0"
              strokeWidth={1}
            />
          ))}
          {ticks.map((tick, i) => (
            <SvgText
              key={`tick-${i}`}
              x={LEFT - 6}
              y={y(tick) + 4}
              fontSize={11}
              fill="#666"
              textAnchor="end"
            >
              {formatValue(tick)}
            </SvgText>
          ))}
          {points.length > 1 && (
            <Polyline points={coords} fill="none" stroke={COLOR} strokeWidth={2} />
          )}
          {points.map((p, i) => (
            <Circle key={`pt-${i}`} cx={x(i)} cy={y(p.value)} r={3.5} fill={COLOR} />
          ))}
          {points.length > 0 && (
            <SvgText x={x(0)} y={height - 6} fontSize={11} fill="#666" textAnchor="start">
              {points[0].label}
            </SvgText>
          )}
          {points.length > 1 && (
            <SvgText
              x={x(points.length - 1)}
              y={height - 6}
              fontSize={11}
              fill="#666"
              textAnchor="end"
            >
              {points[points.length - 1].label}
            </SvgText>
          )}
        </Svg>
      )}
      {points.length === 0 && <Text style={styles.empty}>No data yet.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
  },
  empty: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#666',
  },
});
