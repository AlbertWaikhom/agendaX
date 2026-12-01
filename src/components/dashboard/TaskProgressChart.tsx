import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { CheckCheck } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { TaskItem } from '../../types';
import { AnimatedContainer } from '../planora/AnimatedContainer';

interface TaskProgressChartProps {
  tasks: TaskItem[];
  compact?: boolean;
  fillHeight?: boolean;
  delay?: number;
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const TaskProgressChart: React.FC<TaskProgressChartProps> = React.memo(
  ({ tasks, compact = false, fillHeight = false, delay = 290 }) => {
    const { semantic } = useTheme();
    const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');
    const [chartWidth, setChartWidth] = useState(320);
    const [activeIdx, setActiveIdx] = useState<number | null>(null);

    const points = useMemo(() => {
      const now = new Date();
      if (mode === 'weekly') {
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const currentDay = now.getDay();
        const diffToMon = currentDay === 0 ? -6 : 1 - currentDay;
        const monday = new Date(now);
        monday.setDate(now.getDate() + diffToMon);

        return dayNames.map((label, idx) => {
          const date = new Date(monday);
          date.setDate(monday.getDate() + idx);
          const key = toDateKey(date);
          const dayTasks = tasks.filter((t) => !t.archived && t.dueDate === key);
          const completed = dayTasks.filter((t) => t.completed).length;
          const total = dayTasks.length;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
          return { label, pct, completed, total };
        });
      }

      const year = now.getFullYear();
      const month = now.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const buckets = [
        { label: 'Wk 1', start: 1, end: 7 },
        { label: 'Wk 2', start: 8, end: 14 },
        { label: 'Wk 3', start: 15, end: 21 },
        { label: 'Wk 4', start: 22, end: daysInMonth },
      ];

      return buckets.map((b) => {
        const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
        const bucketTasks = tasks.filter((t) => {
          if (t.archived || !t.dueDate.startsWith(prefix)) return false;
          const dayNum = Number(t.dueDate.slice(8, 10));
          return dayNum >= b.start && dayNum <= b.end;
        });
        const completed = bucketTasks.filter((t) => t.completed).length;
        const total = bucketTasks.length;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { label: b.label, pct, completed, total };
      });
    }, [mode, tasks]);

    const chartHeight = compact ? 132 : 148;
    const padLeft = 36;
    const padRight = 16;
    const padTop = 24;
    const padBottom = 26;
    const plotW = Math.max(chartWidth - padLeft - padRight, 120);
    const plotH = chartHeight - padTop - padBottom;

    const coords = useMemo(() => {
      const count = points.length;
      return points.map((pt, i) => {
        const x = padLeft + (count > 1 ? (i / (count - 1)) * plotW : plotW / 2);
        const y = padTop + plotH - (pt.pct / 100) * plotH;
        return { ...pt, x, y };
      });
    }, [plotH, plotW, points]);

    const { linePath, areaPath } = useMemo(() => {
      if (coords.length === 0) return { linePath: '', areaPath: '' };
      let d = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 1; i < coords.length; i++) {
        const prev = coords[i - 1];
        const curr = coords[i];
        const cpX = (prev.x + curr.x) / 2;
        d += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
      }
      const bottomY = padTop + plotH;
      const area = `${d} L ${coords[coords.length - 1].x} ${bottomY} L ${coords[0].x} ${bottomY} Z`;
      return { linePath: d, areaPath: area };
    }, [coords, plotH]);

    const selectedIdx =
      activeIdx !== null && activeIdx < coords.length
        ? activeIdx
        : coords.reduce((best, cur, idx, arr) => (cur.pct >= arr[best].pct ? idx : best), 0);
    const activeCoord = coords[selectedIdx];

    const handleLayout = (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      if (w > 120) setChartWidth(w);
    };

    return (
      <AnimatedContainer delay={delay} compact={compact} fillHeight={fillHeight}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <View style={[styles.iconBox, { backgroundColor: semantic.analyticsPastel }]}>
              <CheckCheck size={16} color={semantic.primary} strokeWidth={2.2} />
            </View>
            <Text style={[styles.title, { color: semantic.textPrimary }]}>Task Progress</Text>
          </View>

          <View style={[styles.toggleGroup, { backgroundColor: semantic.surfaceSecondary }]}>
            {(['weekly', 'monthly'] as const).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    setMode(m);
                    setActiveIdx(null);
                  }}
                  style={[
                    styles.toggleBtn,
                    active && { backgroundColor: semantic.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      { color: active ? '#FFFFFF' : semantic.textSecondary },
                    ]}
                  >
                    {m === 'weekly' ? 'Weekly' : 'Monthly'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.chartContainer} onLayout={handleLayout}>
          <View style={[styles.yAxis, { height: plotH, top: padTop }]}>
            {['100%', '75%', '50%', '25%'].map((lbl) => (
              <Text key={lbl} style={[styles.yLabel, { color: semantic.textMuted }]}>
                {lbl}
              </Text>
            ))}
          </View>

          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <SvgGradient id="taskAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={semantic.primary} stopOpacity="0.28" />
                <Stop offset="100%" stopColor={semantic.primary} stopOpacity="0.01" />
              </SvgGradient>
              <SvgGradient id="taskLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={semantic.primary} />
                <Stop offset="100%" stopColor={semantic.secondary} />
              </SvgGradient>
            </Defs>

            {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
              const y = padTop + frac * plotH;
              return (
                <Line
                  key={i}
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke={semantic.divider}
                  strokeWidth="1"
                />
              );
            })}

            {!!areaPath && <Path d={areaPath} fill="url(#taskAreaGrad)" />}
            {!!linePath && (
              <Path
                d={linePath}
                stroke="url(#taskLineGrad)"
                strokeWidth="2.6"
                fill="none"
                strokeLinecap="round"
              />
            )}

            {coords.map((c, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <React.Fragment key={c.label}>
                  {isSelected && (
                    <Circle cx={c.x} cy={c.y} r={9} fill={semantic.primary} fillOpacity={0.18} />
                  )}
                  <Circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 4.8 : 3.5}
                    fill={isSelected ? '#FFFFFF' : semantic.primary}
                    stroke={semantic.primary}
                    strokeWidth={1.8}
                  />
                </React.Fragment>
              );
            })}
          </Svg>

          {coords.map((c, idx) => (
            <Pressable
              key={c.label}
              onPress={() => setActiveIdx(idx)}
              style={[
                styles.pointHit,
                { left: c.x - 18, top: 0, height: chartHeight, width: 36 },
              ]}
              accessibilityLabel={`${c.label}: ${c.pct}%`}
            >
              <Text
                style={[
                  styles.xLabel,
                  { color: idx === selectedIdx ? semantic.primary : semantic.textSecondary },
                  idx === selectedIdx && { fontFamily: ThemeTypography.fonts.displayBold },
                ]}
              >
                {c.label}
              </Text>
            </Pressable>
          ))}

          {activeCoord && (
            <View
              style={[
                styles.tooltipPill,
                {
                  backgroundColor: semantic.primary,
                  left: Math.min(Math.max(activeCoord.x - 40, padLeft), chartWidth - 96),
                  top: Math.max(activeCoord.y - 30, 0),
                  pointerEvents: 'none',
                },
              ]}
            >
              <Text style={styles.tooltipText}>
                {activeCoord.total > 0
                  ? `${activeCoord.pct}% (${activeCoord.completed}/${activeCoord.total})`
                  : `${activeCoord.pct}%`}
              </Text>
            </View>
          )}
        </View>
      </AnimatedContainer>
    );
  }
);

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 16,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
  },
  toggleText: {
    fontFamily: ThemeTypography.fonts.displaySemiBold,
    fontSize: 11.5,
  },
  chartContainer: {
    position: 'relative',
    width: '100%',
    minWidth: 0,
  },
  yAxis: {
    position: 'absolute',
    left: 0,
    justifyContent: 'space-between',
    zIndex: 1,
  },
  yLabel: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 9.5,
  },
  pointHit: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  xLabel: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 10.5,
  },
  tooltipPill: {
    position: 'absolute',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tooltipText: {
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 10.5,
    color: '#FFFFFF',
  },
});
