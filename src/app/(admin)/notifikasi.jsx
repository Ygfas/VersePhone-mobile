import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { useFocusEffect, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SkeletonCardList,
  EmptyState,
  ErrorState,
  ConfirmDialog,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatDateTimeId } from '../../lib/format';
import { showAdminToast } from '../../store/admin-toast';

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'unread', label: 'Belum Dibaca' },
  { key: 'payment_review', label: 'Review Bukti' },
  { key: 'low_stock', label: 'Stok Menipis' },
];

const TABS = [
  { key: 'sistem', label: 'Sistem' },
  { key: 'biasa', label: 'Notifikasi Biasa' },
];

export default function AdminNotifications() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('sistem');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    // Dua sumber: notifikasi sistem (pesanan/stok) dan notifikasi biasa
    // (pengumuman yang dibuat admin lewat menu Buat Notifikasi).
    const [sys, ann] = await Promise.allSettled([
      adminFetch('/api/dashboard/notifications?structured=1'),
      adminFetch('/api/dashboard/pengumuman'),
    ]);

    if (sys.status === 'fulfilled') {
      setItems(sys.value.items || []);
      setUnreadCount(Number(sys.value.unreadCount || 0));
    } else {
      setError(sys.reason?.message || 'Gagal memuat notifikasi.');
    }
    if (ann.status === 'fulfilled') {
      setAnnouncements(ann.value.items || []);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  const markRead = async (keys) => {
    if (!keys.length) return;
    setItems((prev) =>
      prev.map((n) => (keys.includes(n.key) ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - keys.length));
    try {
      await adminFetch('/api/dashboard/notifications/read', {
        method: 'POST',
        body: JSON.stringify({ keys }),
      });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menandai terbaca', message: err.message });
    }
  };

  const handleOpenNotif = (item) => {
    if (!item.isRead) {
      markRead([item.key]);
    }
    if (item.target?.route) {
      router.push(item.target.route);
    }
  };

  const confirmDelete = async () => {
    const target = deleteTarget;
    if (!target) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/dashboard/pengumuman?id=${target.id_pengumuman}`, {
        method: 'DELETE',
      });
      setAnnouncements((prev) =>
        prev.filter((n) => n.id_pengumuman !== target.id_pengumuman)
      );
      showAdminToast({ type: 'success', title: 'Notifikasi dihapus' });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menghapus', message: err.message });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const filtered = items.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'payment_review') return n.type === 'payment_review';
    if (filter === 'low_stock') return n.type === 'low_stock';
    return true;
  });

  const renderItem = ({ item }) => {
    const iconMap = {
      payment_review: { icon: 'fact-check', bg: colors.warningSoft, fg: colors.warning },
      low_stock: { icon: 'inventory-2', bg: colors.dangerSoft, fg: colors.danger },
      order_paid: { icon: 'payments', bg: colors.successSoft, fg: colors.success },
      order_created: { icon: 'receipt-long', bg: colors.infoSoft, fg: colors.info },
    };
    const meta = iconMap[item.type] || iconMap.order_created;

    return (
      <TouchableOpacity
        onPress={() => handleOpenNotif(item)}
        accessibilityRole="button"
        style={{
          backgroundColor: item.isRead ? colors.surface : colors.accentSoft,
          borderWidth: 1,
          borderColor: item.isRead ? colors.border : colors.accent,
          borderRadius: radius.md,
          padding: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.sm,
            backgroundColor: meta.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name={meta.icon} size={20} color={meta.fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.body, { color: colors.text, fontWeight: item.isRead ? '500' : '700' }]}>
            {item.title}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
            {item.body}
          </Text>
          {item.timestamp ? (
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              {formatDateTimeId(item.timestamp)}
            </Text>
          ) : null}
        </View>
        {!item.isRead ? (
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
        ) : null}
      </TouchableOpacity>
    );
  };

  // Notifikasi biasa = pengumuman yang dibuat lewat menu Buat Notifikasi.
  const renderAnnouncement = ({ item }) => (
    <View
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
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.sm,
          backgroundColor: colors.infoSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialIcons name="campaign" size={20} color={colors.info} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
          {item.title}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
          {item.body}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
          {formatDateTimeId(item.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => setDeleteTarget(item)}
        accessibilityRole="button"
        accessibilityLabel={`Hapus ${item.title}`}
        style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
      >
        <MaterialIcons name="delete-outline" size={20} color={colors.danger} />
      </TouchableOpacity>
    </View>
  );

  return (
    <AdminShell
      title="Notifikasi"
      subtitle={
        tab === 'sistem'
          ? `${unreadCount} belum dibaca`
          : `${announcements.length} notifikasi biasa`
      }
      showBack
      unreadCount={unreadCount}
      rightAction={
        tab === 'sistem' && unreadCount > 0 ? (
          <TouchableOpacity
            onPress={() => markRead(items.filter((n) => !n.isRead).map((n) => n.key))}
            accessibilityRole="button"
            style={{ minHeight: 44, paddingHorizontal: spacing.sm, justifyContent: 'center' }}
          >
            <Text style={[typography.caption, { color: colors.accentText, fontWeight: '700' }]}>
              Tandai Semua
            </Text>
          </TouchableOpacity>
        ) : null
      }
    >
      <View style={{ flex: 1 }}>
        {/* Pilih sumber notifikasi: sistem atau pengumuman biasa. */}
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.xs,
            padding: spacing.lg,
            paddingBottom: spacing.sm,
          }}
        >
          {TABS.map((t) => {
            const active = t.key === tab;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setTab(t.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  minHeight: 40,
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
                    {
                      color: active ? colors.accentText : colors.textSecondary,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'biasa' ? (
          <FlatList
            data={announcements}
            keyExtractor={(item) => String(item.id_pengumuman)}
            renderItem={renderAnnouncement}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: 32 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor={colors.accent}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="campaign"
                title="Belum ada notifikasi biasa"
                description="Notifikasi yang dibuat lewat menu Buat Notifikasi tampil di sini."
              />
            }
          />
        ) : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
              {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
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

        {loading && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <SkeletonCardList count={5} rowHeight={76} />
          </View>
        ) : error && items.length === 0 ? (
          <View style={{ padding: spacing.lg }}>
            <ErrorState message={error} onRetry={() => load(false)} />
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.key}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: 32 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor={colors.accent}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="notifications-none"
                title="Tidak ada notifikasi"
                description="Semua pembaruan pesanan dan peringatan stok muncul di sini."
              />
            }
          />
            )}
          </>
        )}
      </View>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Hapus notifikasi ini?"
        message={
          deleteTarget
            ? `"${deleteTarget.title}" akan hilang dari daftar notifikasi pengguna.`
            : ''
        }
        confirmLabel="Hapus"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
