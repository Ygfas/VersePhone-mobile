import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SearchField,
  SortSheet,
  SkeletonCardList,
  EmptyState,
  ErrorState,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch, resolveMediaUrl } from '../../lib/admin-api';
import { formatIdr } from '../../lib/format';

const SORT_OPTIONS = [
  { key: 'newest', label: 'Terbaru', dir: 'desc' },
  { key: 'oldest', label: 'Terlama', dir: 'asc' },
  { key: 'name_asc', label: 'Nama A-Z', dir: 'asc' },
  { key: 'name_desc', label: 'Nama Z-A', dir: 'desc' },
  { key: 'price_asc', label: 'Harga Termurah', dir: 'asc' },
  { key: 'price_desc', label: 'Harga Termahal', dir: 'desc' },
  { key: 'stock_asc', label: 'Stok Paling Sedikit', dir: 'asc' },
  { key: 'stock_desc', label: 'Stok Paling Banyak', dir: 'desc' },
];

const STOCK_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'low', label: 'Menipis (<10)' },
  { key: 'out', label: 'Habis (0)' },
];

export default function AdminProduk() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortVisible, setSortVisible] = useState(false);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const abortRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const fetchProducts = useCallback(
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
          compact: '1',
          page: String(targetPage),
          limit: '20',
          sort,
          stock: stockFilter,
        });
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await adminFetch(`/api/dashboard/produk?${params.toString()}`, {
          signal: controller.signal,
        });

        setItems((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
        setTotal(Number(res.total || 0));
        setPage(targetPage);
        setHasMore(Boolean(res.hasMore));
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, sort, stockFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchProducts({ targetPage: 1, append: false });
    }, 0);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  useFocusEffect(
    useCallback(() => {
      fetchProducts({ targetPage: 1, append: false, refresh: true });
    }, [fetchProducts])
  );

  const currentSort = SORT_OPTIONS.find((s) => s.key === sort) || SORT_OPTIONS[0];

  const renderItem = ({ item }) => {
    const imgUri = resolveMediaUrl(item.imageUrl);
    const isOut = Number(item.stok) <= 0;
    const isLow = Number(item.stok) > 0 && Number(item.stok) < 10;

    return (
      <TouchableOpacity
        onPress={() => router.push(`/(admin)/produk/${item.id_produk}`)}
        accessibilityRole="button"
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        {imgUri ? (
          <Image
            source={{ uri: imgUri }}
            style={{ width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
            contentFit="contain"
          />
        ) : (
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.sm,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="smartphone" size={24} color={colors.textMuted} />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {item.nama} · {item.RAM}GB / {item.ROM}
          </Text>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700', marginTop: 2 }]} numberOfLines={1}>
            {item.jenis || item.nama}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={[typography.body, typography.tabular, { color: colors.accentText, fontWeight: '700' }]}>
              {formatIdr(item.hargaIdr)}
            </Text>
            <View
              style={{
                paddingHorizontal: spacing.sm,
                paddingVertical: 2,
                borderRadius: radius.sm,
                backgroundColor: isOut ? colors.dangerSoft : isLow ? colors.warningSoft : colors.surfaceAlt,
              }}
            >
              <Text
                style={[
                  typography.caption,
                  typography.tabular,
                  {
                    color: isOut ? colors.danger : isLow ? colors.warning : colors.textSecondary,
                    fontWeight: '700',
                  },
                ]}
              >
                Stok {item.stok}
              </Text>
            </View>
          </View>
        </View>

        <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <AdminShell
      title="Produk"
      subtitle={`${total} produk terdaftar`}
      rightAction={
        <TouchableOpacity
          onPress={() => router.push('/(admin)/add-product')}
          accessibilityRole="button"
          accessibilityLabel="Tambah produk baru"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      <View style={{ flex: 1 }}>
        {/* Search + Sort + Stock Filter */}
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.sm,
            gap: spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <SearchField
              value={queryInput}
              onChangeText={setQueryInput}
              placeholder="Cari brand, model, SoC..."
            />
            <TouchableOpacity
              onPress={() => setSortVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={`Urutkan: ${currentSort.label}`}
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
              <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
                Urut
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {STOCK_FILTERS.map((f) => {
              const active = f.key === stockFilter;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setStockFilter(f.key)}
                  accessibilityRole="button"
                  style={{
                    minHeight: 36,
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
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {loading && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <SkeletonCardList count={5} rowHeight={88} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <ErrorState message={error} onRetry={() => fetchProducts({ targetPage: 1 })} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id_produk)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 96 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchProducts({ targetPage: 1, refresh: true })}
                tintColor={colors.accent}
              />
            }
            onEndReached={() => {
              if (hasMore && !loadingMore) {
                fetchProducts({ targetPage: page + 1, append: true });
              }
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState
                icon="smartphone"
                title={debouncedQuery ? `Tidak ditemukan "${debouncedQuery}"` : 'Belum ada produk'}
                description={
                  debouncedQuery
                    ? 'Coba kata kunci lain atau reset filter.'
                    : 'Tambahkan produk pertama Anda ke katalog toko.'
                }
                actionLabel={debouncedQuery || stockFilter !== 'all' ? 'Reset Filter' : 'Tambah Produk'}
                onAction={() => {
                  if (debouncedQuery || stockFilter !== 'all') {
                    setQueryInput('');
                    setStockFilter('all');
                  } else {
                    router.push('/(admin)/add-product');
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

        {/* FAB Tambah Produk */}
        <TouchableOpacity
          onPress={() => router.push('/(admin)/add-product')}
          accessibilityRole="button"
          accessibilityLabel="Tambah produk"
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
            Produk
          </Text>
        </TouchableOpacity>
      </View>

      <SortSheet
        visible={sortVisible}
        options={SORT_OPTIONS}
        value={sort}
        onSelect={setSort}
        onClose={() => setSortVisible(false)}
        title="Urutkan Produk"
      />
    </AdminShell>
  );
}
