import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SearchField,
  SortSheet,
  SkeletonCardList,
  EmptyState,
  ErrorState,
  StatusBadge,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatIdr, formatDateTimeId } from '../../lib/format';
import { paymentShortLabel, isCod } from '../../lib/payment-labels';

const STATUS_TABS = [
  { key: 'Semua', label: 'Semua' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Process', label: 'Diproses' },
  { key: 'Shipped', label: 'Dikirim' },
  { key: 'Delivered', label: 'Diterima' },
  { key: 'Success', label: 'Sukses' },
  { key: 'Cancelled', label: 'Batal' },
];

const SORT_OPTIONS = [
  { key: 'newest', label: 'Terbaru', dir: 'desc' },
  { key: 'oldest', label: 'Terlama', dir: 'asc' },
  { key: 'total_desc', label: 'Total Tertinggi', dir: 'desc' },
  { key: 'total_asc', label: 'Total Terendah', dir: 'asc' },
];

export default function AdminInvoice() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [statusTab, setStatusTab] = useState('Semua');
  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [sortVisible, setSortVisible] = useState(false);

  const [items, setItems] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const abortRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(queryInput.trim()), 300);
    return () => clearTimeout(t);
  }, [queryInput]);

  const fetchInvoices = useCallback(
    async ({ targetPage = 1, append = false, refresh = false } = {}) => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (refresh) setRefreshing(true);
      else if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          paginated: '1',
          page: String(targetPage),
          limit: '20',
          sort,
        });
        if (statusTab !== 'Semua') params.set('status', statusTab);
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await adminFetch(`/api/dashboard/invoice?${params.toString()}`, {
          signal: controller.signal,
        });

        setItems((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
        setStatusCounts(res.statusCounts || {});
        setTotal(Number(res.total || 0));
        setPage(targetPage);
        setHasMore(Boolean(res.hasMore));
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [statusTab, debouncedQuery, sort]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchInvoices({ targetPage: 1 });
    }, 0);
    return () => clearTimeout(t);
  }, [fetchInvoices]);

  useFocusEffect(
    useCallback(() => {
      fetchInvoices({ targetPage: 1, refresh: true });
    }, [fetchInvoices])
  );

  const currentSort = SORT_OPTIONS.find((s) => s.key === sort) || SORT_OPTIONS[0];

  const renderItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => router.push(`/(admin)/invoice/${item.id_transaksi}`)}
      accessibilityRole="button"
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.md,
        gap: spacing.xs,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
        <Text
          style={[typography.caption, typography.tabular, { color: colors.textMuted, fontWeight: '600', flex: 1 }]}
          numberOfLines={1}
        >
          {item.kode_transaksi}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          {item.metode ? (
            <View
              style={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: radius.sm,
                backgroundColor: isCod(item.metode) ? colors.warningSoft : colors.surfaceAlt,
              }}
            >
              <Text
                style={[
                  typography.caption,
                  { color: isCod(item.metode) ? colors.warning : colors.textSecondary, fontWeight: '700' },
                ]}
              >
                {paymentShortLabel(item.metode)}
              </Text>
            </View>
          ) : null}
          {item.waitingReview ? (
            <View
              style={{
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: radius.sm,
                backgroundColor: colors.warningSoft,
              }}
            >
              <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
                Cek Bukti
              </Text>
            </View>
          ) : null}
          <StatusBadge status={item.status} />
        </View>
      </View>

      <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
        {item.nama_produk}
      </Text>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
        <Text style={[typography.caption, { color: colors.textSecondary, flex: 1, marginRight: spacing.sm }]} numberOfLines={1}>
          {item.pembeli} · {formatDateTimeId(item.waktu_pembayaran)}
        </Text>
        <Text style={[typography.body, typography.tabular, { color: colors.accentText, fontWeight: '700' }]}>
          {formatIdr(item.hargaIdr)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <AdminShell
      title="Invoice"
      subtitle={`${total} transaksi`}
      rightAction={
        <TouchableOpacity
          onPress={() => router.push('/(admin)/add-invoice')}
          accessibilityRole="button"
          accessibilityLabel="Buat transaksi manual"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <SearchField
              value={queryInput}
              onChangeText={setQueryInput}
              placeholder="Cari kode, pembeli, produk..."
            />
            <TouchableOpacity
              onPress={() => setSortVisible(true)}
              accessibilityRole="button"
              style={{
                minHeight: 44,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <MaterialIcons
                name={currentSort.dir === 'asc' ? 'arrow-upward' : 'arrow-downward'}
                size={16}
                color={colors.accentText}
              />
              <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>Urut</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs, paddingBottom: spacing.xs }}
          >
            {STATUS_TABS.map((tab) => {
              const active = tab.key === statusTab;
              const count = statusCounts[tab.key];
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setStatusTab(tab.key)}
                  accessibilityRole="tab"
                  style={{
                    minHeight: 36,
                    paddingHorizontal: spacing.md,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accentSoft : colors.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? colors.accentText : colors.textSecondary, fontWeight: '600' },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {count !== undefined ? (
                    <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
                      ({count})
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {loading && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <SkeletonCardList count={5} rowHeight={92} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <ErrorState message={error} onRetry={() => fetchInvoices({ targetPage: 1 })} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id_transaksi)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 96 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchInvoices({ targetPage: 1, refresh: true })}
                tintColor={colors.accent}
              />
            }
            onEndReached={() => {
              if (hasMore && !loadingMore) {
                fetchInvoices({ targetPage: page + 1, append: true });
              }
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState
                icon="receipt-long"
                title={debouncedQuery ? `Tidak ditemukan "${debouncedQuery}"` : 'Belum ada transaksi'}
                description="Sesuaikan kata kunci pencarian atau pilih status lain."
                actionLabel={debouncedQuery || statusTab !== 'Semua' ? 'Reset Filter' : 'Buat Transaksi'}
                onAction={() => {
                  if (debouncedQuery || statusTab !== 'Semua') {
                    setQueryInput('');
                    setStatusTab('Semua');
                  } else {
                    router.push('/(admin)/add-invoice');
                  }
                }}
              />
            }
            ListFooterComponent={
              loadingMore ? (
                <View style={{ paddingVertical: spacing.md, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={colors.accent} />
                </View>
              ) : null
            }
          />
        )}

        <TouchableOpacity
          onPress={() => router.push('/(admin)/add-invoice')}
          accessibilityRole="button"
          accessibilityLabel="Buat transaksi baru"
          style={{
            position: 'absolute',
            right: spacing.lg,
            bottom: spacing.lg,
            minHeight: 48,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.md,
            backgroundColor: colors.accent,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          <MaterialIcons name="add" size={20} color={colors.onAccent} />
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
            Transaksi
          </Text>
        </TouchableOpacity>
      </View>

      <SortSheet
        visible={sortVisible}
        options={SORT_OPTIONS}
        value={sort}
        onSelect={setSort}
        onClose={() => setSortVisible(false)}
        title="Urutkan Invoice"
      />
    </AdminShell>
  );
}
