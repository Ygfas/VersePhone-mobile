import React, { useState } from 'react';
import { View, TouchableOpacity, useWindowDimensions } from 'react-native';
import Text from '../Text.jsx';
import Svg, { Path, Circle, Polyline, Polygon, Line } from 'react-native-svg';
import { useAdminTokens, getStatusTone } from '../../theme/tokens';
import { formatCompactIdr, formatIdr, formatDateShortId } from '../../lib/format';
import { EmptyState } from './AdminStates';

export function RevenueLineChart({ data = [] }) {
  const { width } = useWindowDimensions();
  const { colors, spacing, radius, typography } = useAdminTokens();
  const [selectedIdx, setSelectedIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon="show-chart"
        title="Belum ada penjualan di periode ini"
        description="Grafik tren pendapatan akan muncul setelah ada transaksi."
      />
    );
  }

  const chartWidth = Math.max(240, Math.min(width - 64, 680));
  const chartHeight = 160;
  const padLeft = 8;
  const padRight = 8;
  const padTop = 16;
  const padBottom = 24;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const maxRev = Math.max(...data.map((d) => Number(d.revenue || 0)), 1);
  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (data.length - 1)) * innerW;
    const y = padTop + innerH - (Number(d.revenue || 0) / maxRev) * innerH;
    return { x, y, ...d };
  });

  const lineStr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    points.length > 1
      ? `${padLeft},${padTop + innerH} ${lineStr} ${points[points.length - 1].x},${padTop + innerH}`
      : '';

  const activePoint = selectedIdx !== null && points[selectedIdx] ? points[selectedIdx] : points[points.length - 1];

  return (
    <View
      accessibilityLabel="Grafik tren pendapatan harian"
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.lg,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: spacing.md,
        }}
      >
        <View>
          <Text style={[typography.h2, { color: colors.text }]}>Tren Pendapatan</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
            {formatDateShortId(activePoint.date)} ({activePoint.orders} pesanan)
          </Text>
        </View>
        <Text style={[typography.h2, typography.tabular, { color: colors.accentText }]}>
          {formatIdr(activePoint.revenue)}
        </Text>
      </View>

      <Svg width={chartWidth} height={chartHeight}>
        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + innerH * ratio;
          return (
            <Line
              key={ratio}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray="3,3"
            />
          );
        })}

        {areaStr ? (
          <Polygon points={areaStr} fill={colors.accent} fillOpacity={0.1} />
        ) : null}

        {points.length > 1 ? (
          <Polyline
            points={lineStr}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {points.map((p, idx) => {
          const isActive = activePoint.date === p.date;
          return (
            <Circle
              key={p.date}
              cx={p.x}
              cy={p.y}
              r={isActive ? 5 : 3.5}
              fill={isActive ? colors.accent : colors.surface}
              stroke={colors.accent}
              strokeWidth={2}
              onPress={() => setSelectedIdx(idx)}
            />
          );
        })}
      </Svg>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: spacing.xs,
        }}
      >
        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
          {points[0]?.label}
        </Text>
        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
          Puncak: {formatCompactIdr(maxRev)}
        </Text>
        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
          {points[points.length - 1]?.label}
        </Text>
      </View>

      {data.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md }}>
          {data.slice(-6).map((item) => {
            const idx = data.findIndex((d) => d.date === item.date);
            const active = activePoint.date === item.date;
            return (
              <TouchableOpacity
                key={item.date}
                onPress={() => setSelectedIdx(idx)}
                style={{
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    typography.tabular,
                    { color: active ? colors.accentText : colors.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function polarToCartesian(cx, cy, r, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y].join(' ');
}

export function StatusDonutChart({ data = [] }) {
  const { colors, spacing, radius, typography } = useAdminTokens();
  const total = data.reduce((acc, item) => acc + Number(item.count || 0), 0);

  if (!data || data.length === 0 || total === 0) {
    return (
      <EmptyState
        icon="donut-large"
        title="Distribusi status kosong"
        description="Belum ada pesanan pada periode yang dipilih."
      />
    );
  }

  const size = 124;
  const cx = size / 2;
  const cy = size / 2;
  const r = 46;
  const strokeWidth = 14;

  const { list: slices } = data.reduce(
    (acc, item) => {
      const pct = (Number(item.count || 0) / total) * 100;
      const sweep = (Number(item.count || 0) / total) * 360;
      const startAngle = acc.cursor;
      const endAngle = acc.cursor + Math.max(sweep - 2, 1);
      const tone = getStatusTone(item.status, colors);
      acc.list.push({
        ...item,
        pct: Math.round(pct),
        color: tone.text,
        label: tone.label,
        path: sweep >= 359 ? null : describeArc(cx, cy, r, startAngle, endAngle),
      });
      acc.cursor += sweep;
      return acc;
    },
    { cursor: 0, list: [] }
  );

  return (
    <View
      accessibilityLabel="Grafik distribusi status transaksi"
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.lg,
      }}
    >
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.md }]}>
        Status Pesanan
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size} height={size}>
            <Circle cx={cx} cy={cy} r={r} stroke={colors.surfaceAlt} strokeWidth={strokeWidth} fill="none" />
            {slices.map((s) =>
              s.path ? (
                <Path
                  key={s.status}
                  d={s.path}
                  stroke={s.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="butt"
                  fill="none"
                />
              ) : (
                <Circle
                  key={s.status}
                  cx={cx}
                  cy={cy}
                  r={r}
                  stroke={s.color}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
              )
            )}
          </Svg>
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <Text style={[typography.h1, typography.tabular, { color: colors.text }]}>{total}</Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Total</Text>
          </View>
        </View>

        <View style={{ flex: 1, gap: spacing.sm }}>
          {slices.map((s) => (
            <View
              key={s.status}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: s.color }} />
                <Text style={[typography.caption, { color: colors.text }]} numberOfLines={1}>
                  {s.label}
                </Text>
              </View>
              <Text style={[typography.caption, typography.tabular, { color: colors.textSecondary }]}>
                {s.count} ({s.pct}%)
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function TopProductsBarChart({ data = [] }) {
  const { colors, spacing, radius, typography } = useAdminTokens();

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon="bar-chart"
        title="Belum ada produk terjual"
        description="Peringkat produk terlaris muncul setelah ada pesanan dibayar."
      />
    );
  }

  const maxRev = Math.max(...data.map((d) => Number(d.revenue || 0)), 1);

  return (
    <View
      accessibilityLabel="Grafik 5 produk terlaris"
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.lg,
      }}
    >
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.md }]}>
        5 Produk Terlaris
      </Text>
      <View style={{ gap: spacing.md }}>
        {data.map((item, idx) => {
          const pct = Math.max(6, Math.round((Number(item.revenue || 0) / maxRev) * 100));
          return (
            <View key={item.id_produk || idx}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: spacing.xs,
                }}
              >
                <Text
                  style={[typography.body, { color: colors.text, fontWeight: '600', flex: 1, marginRight: spacing.sm }]}
                  numberOfLines={1}
                >
                  {idx + 1}. {item.model || item.nama}
                </Text>
                <Text style={[typography.caption, typography.tabular, { color: colors.textSecondary }]}>
                  {item.qty} unit · {formatCompactIdr(item.revenue)}
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: radius.sm,
                  backgroundColor: colors.surfaceAlt,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${pct}%`,
                    backgroundColor: colors.accent,
                    borderRadius: radius.sm,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
