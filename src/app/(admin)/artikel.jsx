import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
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
  ConfirmDialog,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch, resolveMediaUrl } from '../../lib/admin-api';
import { estimateReadingStats } from '../../lib/format';
import { showAdminToast } from '../../store/admin-toast';

const SORT_OPTIONS = [
  { key: 'newest', label: 'Terbaru', dir: 'desc' },
  { key: 'oldest', label: 'Terlama', dir: 'asc' },
  { key: 'title_asc', label: 'Judul A-Z', dir: 'asc' },
  { key: 'title_desc', label: 'Judul Z-A', dir: 'desc' },
];

export default function AdminArtikel() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [sortVisible, setSortVisible] = useState(false);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(queryInput.trim()), 300);
    return () => clearTimeout(t);
  }, [queryInput]);

  const fetchArticles = useCallback(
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
        });
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await adminFetch(`/api/dashboard/artikel?${params.toString()}`, {
          signal: controller.signal,
        });
        setItems((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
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
    [debouncedQuery, sort]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchArticles({ targetPage: 1 });
    }, 0);
    return () => clearTimeout(t);
  }, [fetchArticles]);

  useFocusEffect(
    useCallback(() => {
      fetchArticles({ targetPage: 1, refresh: true });
    }, [fetchArticles])
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/dashboard/artikel/${deleteTarget.id_artikel}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((a) => a.id_artikel !== deleteTarget.id_artikel));
      setTotal((t) => Math.max(0, t - 1));
      showAdminToast({ type: 'success', title: 'Artikel dihapus' });
      setDeleteTarget(null);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menghapus artikel', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const currentSort = SORT_OPTIONS.find((s) => s.key === sort) || SORT_OPTIONS[0];

  const renderItem = ({ item }) => {
    const imgUri = resolveMediaUrl(item.imageUrl);
    const stats = estimateReadingStats(item.konten);

    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.md,
          flexDirection: 'row',
          gap: spacing.md,
        }}
      >
        {imgUri ? (
          <Image
            source={{ uri: imgUri }}
            style={{ width: 76, height: 76, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
            contentFit="cover"
          />
        ) : (
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: radius.sm,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="article" size={26} color={colors.textMuted} />
          </View>
        )}

        <View style={{ flex: 1, justifyContent: 'space-between' }}>
          <View>
            <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]} numberOfLines={2}>
              {item.judul}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={1}>
              {item.sumber || 'versephone.id'} · {stats.words} kata ({stats.minutes} mnt baca)
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <TouchableOpacity
              onPress={() => router.push(`/(admin)/add-artikel?id=${item.id_artikel}`)}
              accessibilityRole="button"
              style={{
                minHeight: 36,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                backgroundColor: colors.surfaceAlt,
                borderWidth: 1,
                borderColor: colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <MaterialIcons name="edit" size={14} color={colors.text} />
              <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>Ubah</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setDeleteTarget(item)}
              accessibilityRole="button"
              style={{
                minHeight: 36,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                backgroundColor: colors.dangerSoft,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <MaterialIcons name="delete-outline" size={14} color={colors.danger} />
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '600' }]}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <AdminShell
      title="Artikel"
      subtitle={`${total} artikel`}
      rightAction={
        <TouchableOpacity
          onPress={() => router.push('/(admin)/add-artikel')}
          accessibilityRole="button"
          accessibilityLabel="Tulis artikel baru"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, flexDirection: 'row', gap: spacing.sm }}>
          <SearchField
            value={queryInput}
            onChangeText={setQueryInput}
            placeholder="Cari judul, konten, sumber..."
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

        {loading && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <SkeletonCardList count={4} rowHeight={104} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <ErrorState message={error} onRetry={() => fetchArticles({ targetPage: 1 })} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id_artikel)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 96 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchArticles({ targetPage: 1, refresh: true })}
                tintColor={colors.accent}
              />
            }
            onEndReached={() => {
              if (hasMore && !loadingMore) {
                fetchArticles({ targetPage: page + 1, append: true });
              }
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState
                icon="article"
                title={debouncedQuery ? `Tidak ditemukan "${debouncedQuery}"` : 'Belum ada artikel'}
                description="Tulis berita atau ulasan gadget untuk pelanggan VersePhone."
                actionLabel={debouncedQuery ? 'Reset Pencarian' : 'Tulis Artikel'}
                onAction={() => {
                  if (debouncedQuery) setQueryInput('');
                  else router.push('/(admin)/add-artikel');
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
          onPress={() => router.push('/(admin)/add-artikel')}
          accessibilityRole="button"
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
          <MaterialIcons name="edit" size={18} color={colors.onAccent} />
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
            Artikel
          </Text>
        </TouchableOpacity>
      </View>

      <SortSheet
        visible={sortVisible}
        options={SORT_OPTIONS}
        value={sort}
        onSelect={setSort}
        onClose={() => setSortVisible(false)}
        title="Urutkan Artikel"
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={`Hapus "${deleteTarget?.judul}"?`}
        message="Artikel yang dihapus tidak lagi tampil di beranda pengguna."
        confirmLabel="Hapus"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
