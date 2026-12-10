import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { useFocusEffect } from 'expo-router';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SearchField,
  SkeletonCardList,
  EmptyState,
  ErrorState,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatDateTimeId } from '../../lib/format';

const ENTITIES = [
  { key: 'all', label: 'Semua' },
  { key: 'transaksi', label: 'Transaksi' },
  { key: 'produk', label: 'Produk' },
  { key: 'artikel', label: 'Artikel' },
  { key: 'user', label: 'Pengguna' },
  { key: 'store_settings', label: 'Pengaturan' },
];

export default function AdminAktivitas() {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [entity, setEntity] = useState('all');

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(queryInput.trim()), 300);
    return () => clearTimeout(t);
  }, [queryInput]);

  const load = useCallback(
    async ({ targetPage = 1, append = false, refresh = false } = {}) => {
      if (refresh) setRefreshing(true);
      else if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: '25',
          entity,
        });
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await adminFetch(`/api/dashboard/audit?${params.toString()}`);
        setItems((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
        setPage(targetPage);
        setHasMore(Boolean(res.hasMore));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, entity]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      load({ targetPage: 1 });
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load({ targetPage: 1, refresh: true });
    }, [load])
  );

  const renderItem = ({ item }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.md,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[typography.caption, { color: colors.accentText, fontWeight: '700' }]}>
          {item.action} · {item.entity} #{item.entity_id}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {formatDateTimeId(item.created_at)}
        </Text>
      </View>
      {item.detail ? (
        <Text style={[typography.body, { color: colors.text }]}>{item.detail}</Text>
      ) : null}
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        Oleh: {item.actor_name}
      </Text>
    </View>
  );

  return (
    <AdminShell title="Log Aktivitas" subtitle="Jejak perubahan admin">
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
          <SearchField
            value={queryInput}
            onChangeText={setQueryInput}
            placeholder="Cari admin, aksi, detail..."
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
            {ENTITIES.map((e) => {
              const active = entity === e.key;
              return (
                <TouchableOpacity
                  key={e.key}
                  onPress={() => setEntity(e.key)}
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
                    {e.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {loading && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <SkeletonCardList count={5} rowHeight={76} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <ErrorState message={error} onRetry={() => load({ targetPage: 1 })} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: 32 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load({ targetPage: 1, refresh: true })}
                tintColor={colors.accent}
              />
            }
            onEndReached={() => {
              if (hasMore && !loadingMore) load({ targetPage: page + 1, append: true });
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState
                icon="history"
                title="Belum ada log aktivitas"
                description="Setiap perubahan produk, status pesanan, dan pengaturan akan tercatat di sini."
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
      </View>
    </AdminShell>
  );
}
