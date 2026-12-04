import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SkeletonCardList,
  EmptyState,
  ErrorState,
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

export default function AdminNotifications() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/notifications?structured=1');
      setItems(res.items || []);
      setUnreadCount(Number(res.unreadCount || 0));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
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

  return (
    <AdminShell
      title="Notifikasi"
      subtitle={`${unreadCount} belum dibaca`}
      showBack
      unreadCount={unreadCount}
      rightAction={
        unreadCount > 0 ? (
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, padding: spacing.lg, paddingBottom: spacing.sm }}>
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
      </View>
    </AdminShell>
  );
}
