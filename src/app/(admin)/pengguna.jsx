import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { useFocusEffect } from 'expo-router';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SearchField,
  SkeletonCardList,
  EmptyState,
  ErrorState,
  ConfirmDialog,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatIdr } from '../../lib/format';
import { useAuth } from '../../store/auth';
import { showAdminToast } from '../../store/admin-toast';

const ROLE_FILTERS = [
  { key: '', label: 'Semua' },
  { key: 'user', label: 'Pelanggan' },
  { key: 'admin', label: 'Admin' },
];

export default function AdminPengguna() {
  const { user: currentUser } = useAuth();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [roleTarget, setRoleTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(queryInput.trim()), 300);
    return () => clearTimeout(t);
  }, [queryInput]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (debouncedQuery) params.set('q', debouncedQuery);
        if (roleFilter) params.set('role', roleFilter);
        const res = await adminFetch(`/api/dashboard/users?${params.toString()}`);
        setItems(res.items || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, roleFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      load(false);
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load(true);
    }, [load])
  );

  const handleToggleRole = async () => {
    if (!roleTarget) return;
    const nextRole = roleTarget.role === 'admin' ? 'user' : 'admin';
    setBusy(true);
    try {
      await adminFetch(`/api/dashboard/users/${roleTarget.id_user}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setItems((prev) =>
        prev.map((u) => (u.id_user === roleTarget.id_user ? { ...u, role: nextRole } : u))
      );
      showAdminToast({
        type: 'success',
        title: 'Role diperbarui',
        message: `${roleTarget.username} kini berstatus ${nextRole}.`,
      });
      setRoleTarget(null);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal ubah role', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const renderItem = ({ item }) => {
    const isAdmin = item.role === 'admin';
    const isSelf = item.id_user === currentUser?.id_user;

    return (
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.md,
          gap: spacing.xs,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
              {item.username} {isSelf ? '(Anda)' : ''}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {item.email} · {item.no_hp || '-'}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
              borderRadius: radius.sm,
              backgroundColor: isAdmin ? colors.accentSoft : colors.surfaceAlt,
            }}
          >
            <Text
              style={[
                typography.caption,
                { color: isAdmin ? colors.accentText : colors.textSecondary, fontWeight: '700' },
              ]}
            >
              {isAdmin ? 'Admin' : 'User'}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: spacing.xs,
            paddingTop: spacing.xs,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
            {item.orderCount} pesanan · Total belanja {formatIdr(item.totalSpent)}
          </Text>

          {!isSelf ? (
            <TouchableOpacity
              onPress={() => setRoleTarget(item)}
              accessibilityRole="button"
              style={{
                minHeight: 36,
                paddingHorizontal: spacing.sm,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.caption, { color: colors.accentText, fontWeight: '600' }]}>
                {isAdmin ? 'Jadikan User' : 'Jadikan Admin'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <AdminShell title="Pengguna" subtitle={`${items.length} akun terdaftar`}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
          <SearchField
            value={queryInput}
            onChangeText={setQueryInput}
            placeholder="Cari username, email, no HP..."
          />
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {ROLE_FILTERS.map((f) => {
              const active = roleFilter === f.key;
              return (
                <TouchableOpacity
                  key={f.key || 'all'}
                  onPress={() => setRoleFilter(f.key)}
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
            <ErrorState message={error} onRetry={() => load(false)} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id_user)}
            renderItem={renderItem}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 32 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor={colors.accent}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="people-outline"
                title="Tidak ada pengguna"
                description="Belum ada akun yang sesuai dengan filter."
              />
            }
          />
        )}
      </View>

      <ConfirmDialog
        visible={Boolean(roleTarget)}
        title={`Ubah Role "${roleTarget?.username}"?`}
        message={
          roleTarget?.role === 'admin'
            ? 'Pengguna ini tidak lagi bisa mengakses dashboard admin.'
            : 'Pengguna ini akan mendapatkan akses penuh ke dashboard admin.'
        }
        confirmLabel="Ubah Role"
        loading={busy}
        onConfirm={handleToggleRole}
        onCancel={() => setRoleTarget(null)}
      />
    </AdminShell>
  );
}
