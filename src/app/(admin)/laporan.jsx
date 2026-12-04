import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import * as Print from 'expo-print';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SearchField,
  SkeletonCardList,
  EmptyState,
  ErrorState,
  StatusBadge,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch, downloadAndShareReport } from '../../lib/admin-api';
import { formatIdr, formatDateTimeId } from '../../lib/format';
import { buildReportPdfHtml } from '../../lib/receipt-html';
import { showAdminToast } from '../../store/admin-toast';

const PERIODS = [
  { key: 'today', label: 'Hari ini' },
  { key: '7d', label: '7 hari' },
  { key: '30d', label: '30 hari' },
  { key: 'month', label: 'Bulan ini' },
  { key: 'all', label: 'Semua' },
];

const STATUS_FILTERS = [
  { key: 'Semua', label: 'Semua Status' },
  { key: 'PAID', label: 'Diakui Pendapatan' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Cancelled', label: 'Dibatalkan' },
];

export default function AdminLaporan() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [period, setPeriod] = useState('30d');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortCol, setSortCol] = useState('newest');

  const [summary, setSummary] = useState({
    totalTransactions: 0,
    paidCount: 0,
    pendingCount: 0,
    cancelledCount: 0,
    netRevenue: 0,
  });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(queryInput.trim()), 300);
    return () => clearTimeout(t);
  }, [queryInput]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams({
      structured: '1',
      period,
      sort: sortCol,
    });
    if (statusFilter !== 'Semua') params.set('status', statusFilter);
    if (debouncedQuery) params.set('q', debouncedQuery);
    return params.toString();
  }, [period, statusFilter, debouncedQuery, sortCol]);

  const loadReport = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await adminFetch(`/api/dashboard/laporan?${buildQueryString()}`);
        setSummary(res.summary || {});
        setItems(res.items || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildQueryString]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      loadReport(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadReport]);

  useFocusEffect(
    useCallback(() => {
      loadReport(true);
    }, [loadReport])
  );

  const toggleSort = (ascKey, descKey) => {
    setSortCol((prev) => (prev === descKey ? ascKey : descKey));
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const qs = buildQueryString();
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      await downloadAndShareReport(
        `/api/dashboard/laporan/export-excel?${qs}`,
        `laporan-transaksi-${period}-${stamp}.xlsx`
      );
      showAdminToast({
        type: 'success',
        title: 'Excel siap',
        message: 'File laporan .xlsx berhasil dibuat.',
      });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal ekspor Excel', message: err.message });
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = async () => {
    setExporting(true);
    try {
      const periodLabel = PERIODS.find((p) => p.key === period)?.label || period;
      const html = buildReportPdfHtml({ summary, items, periodLabel });
      await Print.printAsync({ html });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal mencetak PDF', message: err.message });
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminShell title="Laporan" subtitle="Rekapitulasi & Ekspor Transaksi">
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadReport(true)}
            tintColor={colors.accent}
          />
        }
      >
        {/* Filter Periode */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
          {PERIODS.map((p) => {
            const active = p.key === period;
            return (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={{
                  minHeight: 38,
                  paddingHorizontal: spacing.md,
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
                    { color: active ? colors.onAccent : colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Filter Status */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
          {STATUS_FILTERS.map((s) => {
            const active = s.key === statusFilter;
            return (
              <TouchableOpacity
                key={s.key}
                onPress={() => setStatusFilter(s.key)}
                style={{
                  minHeight: 34,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    { color: active ? colors.accentText : colors.textSecondary, fontWeight: '600' },
                  ]}
                >
                  {s.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <SearchField
          value={queryInput}
          onChangeText={setQueryInput}
          placeholder="Cari kode transaksi, pembeli, produk..."
        />

        {/* Ringkasan */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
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
            <Text style={[typography.caption, { color: colors.textMuted }]}>Pendapatan Bersih</Text>
            <Text style={[typography.h2, typography.tabular, { color: colors.accentText, marginTop: 4 }]} numberOfLines={1}>
              {formatIdr(summary.netRevenue || 0)}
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
            <Text style={[typography.caption, { color: colors.textMuted }]}>Transaksi</Text>
            <Text style={[typography.h2, typography.tabular, { color: colors.text, marginTop: 4 }]}>
              {summary.totalTransactions || 0} ({summary.paidCount || 0} dibayar)
            </Text>
          </View>
        </View>

        {/* Tombol Ekspor */}
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TouchableOpacity
            onPress={handleExportExcel}
            disabled={exporting}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: radius.sm,
              backgroundColor: colors.accent,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
            }}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <>
                <MaterialIcons name="table-view" size={18} color={colors.onAccent} />
                <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
                  Ekspor Excel (.xlsx)
                </Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handlePrintPdf}
            disabled={exporting}
            accessibilityRole="button"
            style={{
              minHeight: 44,
              paddingHorizontal: spacing.lg,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
            }}
          >
            <MaterialIcons name="print" size={18} color={colors.text} />
            <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>PDF</Text>
          </TouchableOpacity>
        </View>

        {/* Tabel Horizontal */}
        {loading && items.length === 0 ? (
          <SkeletonCardList count={4} rowHeight={72} />
        ) : error && items.length === 0 ? (
          <ErrorState message={error} onRetry={() => loadReport(false)} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="analytics"
            title="Tidak ada data transaksi"
            description="Coba ubah periode atau filter status di atas."
          />
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              overflow: 'hidden',
            }}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View>
                {/* Header Kolom */}
                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: colors.surfaceAlt,
                    borderBottomWidth: 1,
                    borderColor: colors.border,
                    paddingVertical: spacing.sm,
                    paddingHorizontal: spacing.md,
                  }}
                >
                  <TouchableOpacity
                    onPress={() => toggleSort('oldest', 'newest')}
                    style={{ width: 170, flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Kode & Waktu</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => toggleSort('customer_asc', 'customer_desc')}
                    style={{ width: 130 }}
                  >
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Pelanggan</Text>
                  </TouchableOpacity>
                  <View style={{ width: 160 }}>
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Produk</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => toggleSort('status_asc', 'status_desc')}
                    style={{ width: 100 }}
                  >
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Status</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => toggleSort('total_asc', 'total_desc')}
                    style={{ width: 130, alignItems: 'flex-end' }}
                  >
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Nilai (IDR)</Text>
                  </TouchableOpacity>
                </View>

                {items.map((r) => (
                  <TouchableOpacity
                    key={r.id_transaksi}
                    onPress={() => router.push(`/(admin)/invoice/${r.id_transaksi}`)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: spacing.md,
                      paddingHorizontal: spacing.md,
                      borderBottomWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <View style={{ width: 170, paddingRight: spacing.sm }}>
                      <Text style={[typography.caption, typography.tabular, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>
                        {r.kode_transaksi}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                        {formatDateTimeId(r.waktu_pembayaran)}
                      </Text>
                    </View>
                    <Text style={[typography.caption, { color: colors.text, width: 130, paddingRight: spacing.sm }]} numberOfLines={1}>
                      {r.pembeli}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, width: 160, paddingRight: spacing.sm }]} numberOfLines={1}>
                      {r.nama_produk}
                    </Text>
                    <View style={{ width: 100 }}>
                      <StatusBadge status={r.status} />
                    </View>
                    <Text
                      style={[
                        typography.caption,
                        typography.tabular,
                        { width: 130, textAlign: 'right', color: r.isPaid ? colors.accentText : colors.textMuted, fontWeight: '700' },
                      ]}
                    >
                      {formatIdr(r.hargaIdr)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </AdminShell>
  );
}
