import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SkeletonBlock,
  ErrorState,
  EmptyState,
  StatusBadge,
} from '../../components/admin/AdminStates';
import {
  RevenueLineChart,
  StatusDonutChart,
  TopProductsBarChart,
} from '../../components/admin/AdminCharts';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatIdr, formatDateTimeId } from '../../lib/format';

const PERIODS = [
  { key: 'today', label: 'Hari ini' },
  { key: '7d', label: '7 hari' },
  { key: '30d', label: '30 hari' },
  { key: 'all', label: 'Semua' },
];

function DeltaPill({ pct, colors, typography }) {
  if (pct === null || pct === undefined) return null;
  const up = pct >= 0;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        backgroundColor: up ? colors.successSoft : colors.dangerSoft,
      }}
    >
      <MaterialIcons
        name={up ? 'trending-up' : 'trending-down'}
        size={13}
        color={up ? colors.success : colors.danger}
      />
      <Text
        style={[
          typography.caption,
          typography.tabular,
          { color: up ? colors.success : colors.danger, fontWeight: '700', marginLeft: 3 },
        ]}
      >
        {up ? `+${pct}%` : `${pct}%`}
      </Text>
    </View>
  );
}

export default function AdminOverview() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();
  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [ov, notif] = await Promise.all([
          adminFetch(`/api/dashboard/overview?period=${period}`),
          adminFetch('/api/dashboard/notifications?structured=1').catch(() => ({ unreadCount: 0 })),
        ]);
        setData(ov);
        setUnreadCount(Number(notif?.unreadCount || 0));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      loadData(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData(true);
    }, [loadData])
  );

  const kpi = data?.kpi;

  return (
    <AdminShell title="Overview" subtitle="Ringkasan Toko VersePhone" unreadCount={unreadCount}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={colors.accent}
          />
        }
      >
        {/* Filter Periode */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {PERIODS.map((p) => {
            const active = p.key === period;
            return (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPeriod(p.key)}
                accessibilityRole="button"
                accessibilityLabel={`Filter periode ${p.label}`}
                style={{
                  minHeight: 40,
                  paddingHorizontal: spacing.lg,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.accent : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.onAccent : colors.textSecondary,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && !data ? (
          <View style={{ gap: spacing.md }}>
            <SkeletonBlock height={116} radius={radius.md} />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <SkeletonBlock height={92} style={{ flex: 1 }} radius={radius.md} />
              <SkeletonBlock height={92} style={{ flex: 1 }} radius={radius.md} />
            </View>
            <SkeletonBlock height={200} radius={radius.md} />
          </View>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => loadData(false)} />
        ) : data ? (
          <>
            {/* Banner Aksi: Review Pembayaran */}
            {kpi?.pendingReviewCount > 0 ? (
              <TouchableOpacity
                onPress={() => router.push('/(admin)/pembayaran')}
                accessibilityRole="button"
                style={{
                  backgroundColor: colors.warningSoft,
                  borderWidth: 1,
                  borderColor: colors.warning,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: spacing.sm }}>
                  <MaterialIcons name="fact-check" size={20} color={colors.warning} />
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
                      {kpi.pendingReviewCount} bukti transfer menunggu verifikasi
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Ketuk untuk review & setujui pembayaran
                    </Text>
                  </View>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.warning} />
              </TouchableOpacity>
            ) : null}

            {/* Focal Hero Card: Pendapatan Bersih */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.lg,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600' }]}>
                  PENDAPATAN BERSIH
                </Text>
                <DeltaPill pct={kpi?.revenueDeltaPct} colors={colors} typography={typography} />
              </View>
              <Text
                style={[
                  { fontSize: 28, lineHeight: 34, fontWeight: '800', color: colors.text, marginTop: spacing.xs },
                  typography.tabular,
                ]}
              >
                {formatIdr(kpi?.revenue || 0)}
              </Text>
              <Text style={[typography.caption, typography.tabular, { color: colors.textMuted, marginTop: spacing.xs }]}>
                Dari {kpi?.paidCount || 0} pesanan dibayar · Konversi {kpi?.conversionRate || 0}%
              </Text>
            </View>

            {/* 2x2 Secondary Metrics */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
              <View
                style={{
                  width: '48%',
                  flexGrow: 1,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Total Pesanan</Text>
                  <DeltaPill pct={kpi?.orderDeltaPct} colors={colors} typography={typography} />
                </View>
                <Text style={[typography.h1, typography.tabular, { color: colors.text, marginTop: spacing.xs }]}>
                  {kpi?.orderCount || 0}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {kpi?.pendingCount || 0} pending · {kpi?.cancelledCount || 0} batal
                </Text>
              </View>

              <View
                style={{
                  width: '48%',
                  flexGrow: 1,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>Rata-rata Order</Text>
                  <DeltaPill pct={kpi?.aovDeltaPct} colors={colors} typography={typography} />
                </View>
                <Text
                  style={[typography.h2, typography.tabular, { color: colors.text, marginTop: spacing.xs }]}
                  numberOfLines={1}
                >
                  {formatIdr(kpi?.avgOrderValue || 0)}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  Per pesanan dibayar
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => router.push('/(admin)/produk')}
                accessibilityRole="button"
                style={{
                  width: '48%',
                  flexGrow: 1,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                <Text style={[typography.caption, { color: colors.textMuted }]}>Katalog Produk</Text>
                <Text style={[typography.h1, typography.tabular, { color: colors.text, marginTop: spacing.xs }]}>
                  {kpi?.totalProduk || 0}
                </Text>
                <Text
                  style={[
                    typography.caption,
                    { color: kpi?.lowStockCount > 0 ? colors.warning : colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {kpi?.lowStockCount || 0} stok menipis (&lt; 10)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/(admin)/pengguna')}
                accessibilityRole="button"
                style={{
                  width: '48%',
                  flexGrow: 1,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                <Text style={[typography.caption, { color: colors.textMuted }]}>Pengguna & Artikel</Text>
                <Text style={[typography.h1, typography.tabular, { color: colors.text, marginTop: spacing.xs }]}>
                  {kpi?.totalUser || 0}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {kpi?.totalArtikel || 0} artikel terbit
                </Text>
              </TouchableOpacity>
            </View>

            {/* Charts */}
            <RevenueLineChart data={data.salesSeries} />
            <StatusDonutChart data={data.statusBreakdown} />
            <TopProductsBarChart data={data.topProducts} />

            {/* 5 Pesanan Terbaru */}
            <View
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
                  alignItems: 'center',
                  marginBottom: spacing.md,
                }}
              >
                <Text style={[typography.h2, { color: colors.text }]}>Pesanan Terbaru</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(admin)/invoice')}
                  accessibilityRole="button"
                  style={{ minHeight: 36, justifyContent: 'center' }}
                >
                  <Text style={[typography.caption, { color: colors.accentText, fontWeight: '700' }]}>
                    Lihat Semua
                  </Text>
                </TouchableOpacity>
              </View>

              {data.recentOrders?.length ? (
                <View style={{ gap: spacing.sm }}>
                  {data.recentOrders.map((ord) => (
                    <TouchableOpacity
                      key={ord.id_transaksi}
                      onPress={() => router.push(`/(admin)/invoice/${ord.id_transaksi}`)}
                      accessibilityRole="button"
                      style={{
                        minHeight: 56,
                        paddingVertical: spacing.sm,
                        borderBottomWidth: 1,
                        borderColor: colors.border,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: spacing.sm,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>
                          {ord.nama_produk}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={1}>
                          {ord.pembeli} · {formatDateTimeId(ord.waktu_pembayaran)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <Text style={[typography.caption, typography.tabular, { color: colors.text, fontWeight: '700' }]}>
                          {formatIdr(ord.hargaIdr)}
                        </Text>
                        <StatusBadge status={ord.status} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <EmptyState icon="receipt-long" title="Belum ada pesanan" />
              )}
            </View>

            {/* Stok Menipis */}
            {data.lowStockItems?.length > 0 ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.lg,
                }}
              >
                <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.md }]}>
                  Peringatan Stok Menipis
                </Text>
                <View style={{ gap: spacing.sm }}>
                  {data.lowStockItems.map((item) => (
                    <TouchableOpacity
                      key={item.id_produk}
                      onPress={() => router.push(`/(admin)/produk/${item.id_produk}`)}
                      accessibilityRole="button"
                      style={{
                        minHeight: 48,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottomWidth: 1,
                        borderColor: colors.border,
                        paddingVertical: spacing.sm,
                      }}
                    >
                      <View style={{ flex: 1, marginRight: spacing.sm }}>
                        <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>
                          {item.model || item.nama}
                        </Text>
                        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
                          {formatIdr(item.hargaIdr)}
                        </Text>
                      </View>
                      <View
                        style={{
                          paddingHorizontal: spacing.sm,
                          paddingVertical: spacing.xs,
                          borderRadius: radius.sm,
                          backgroundColor: item.stok <= 0 ? colors.dangerSoft : colors.warningSoft,
                        }}
                      >
                        <Text
                          style={[
                            typography.caption,
                            typography.tabular,
                            { color: item.stok <= 0 ? colors.danger : colors.warning, fontWeight: '700' },
                          ]}
                        >
                          Sisa {item.stok}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </AdminShell>
  );
}
