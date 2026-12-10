import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Modal,
  Pressable,
  RefreshControl} from 'react-native';
import Text from '../../components/Text.jsx';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SkeletonCardList,
  EmptyState,
  ErrorState,
  ConfirmDialog,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatIdr, formatDateTimeId } from '../../lib/format';
import { showAdminToast } from '../../store/admin-toast';

export default function PaymentReviewScreen() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [zoomUri, setZoomUri] = useState(null);
  const [decision, setDecision] = useState(null); // { order_id, action }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/payment-review');
      setItems(res.items || []);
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

  const handleConfirmDecision = async () => {
    if (!decision) return;
    setBusy(true);
    try {
      await adminFetch('/api/dashboard/payment-review', {
        method: 'PATCH',
        body: JSON.stringify(decision),
      });
      setItems((prev) => prev.filter((i) => i.order_id !== decision.order_id));
      showAdminToast({
        type: 'success',
        title: decision.action === 'approve' ? 'Pembayaran disetujui' : 'Pembayaran ditolak',
        message: `Order ${decision.order_id} telah diproses.`,
      });
      setDecision(null);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal memproses', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const renderItem = ({ item }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <TouchableOpacity onPress={() => setZoomUri(item.bukti)} accessibilityRole="button">
        <Image
          source={{ uri: item.bukti }}
          style={{ width: '100%', height: 180, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
          contentFit="contain"
        />
      </TouchableOpacity>

      <View style={{ gap: 2 }}>
        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
          {item.order_id} · {formatDateTimeId(item.waktu)}
        </Text>
        <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
          {item.nama_produk || 'Produk'}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {item.pembeli} ({item.kontak}) · {formatIdr(item.hargaIdr)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <TouchableOpacity
          onPress={() => router.push(`/(admin)/invoice/${item.id_transaksi}`)}
          style={{
            minHeight: 44,
            paddingHorizontal: spacing.md,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>Detail</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setDecision({ order_id: item.order_id, action: 'reject' })}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: radius.sm,
            backgroundColor: colors.dangerSoft,
            borderWidth: 1,
            borderColor: colors.danger,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>Tolak</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setDecision({ order_id: item.order_id, action: 'approve' })}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: radius.sm,
            backgroundColor: colors.success,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.caption, { color: '#FFFFFF', fontWeight: '700' }]}>Setujui</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <AdminShell title="Review Pembayaran" subtitle={`${items.length} bukti menunggu verifikasi`}>
      {loading && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={3} rowHeight={160} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.order_id}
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
              icon="verified"
              title="Semua bukti sudah diverifikasi"
              description="Tidak ada bukti transfer manual yang menunggu persetujuan."
            />
          }
        />
      )}

      <Modal visible={Boolean(zoomUri)} transparent animationType="fade" onRequestClose={() => setZoomUri(null)}>
        <Pressable
          onPress={() => setZoomUri(null)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: spacing.lg }}
        >
          {zoomUri ? <Image source={{ uri: zoomUri }} style={{ width: '100%', height: '80%' }} contentFit="contain" /> : null}
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={Boolean(decision)}
        title={decision?.action === 'approve' ? 'Setujui Pembayaran?' : 'Tolak Pembayaran?'}
        message={
          decision?.action === 'approve'
            ? `Order ${decision?.order_id} akan diubah ke status Diproses.`
            : `Order ${decision?.order_id} akan dibatalkan dan stok produk dikembalikan.`
        }
        confirmLabel={decision?.action === 'approve' ? 'Setujui' : 'Tolak'}
        destructive={decision?.action === 'reject'}
        loading={busy}
        onConfirm={handleConfirmDecision}
        onCancel={() => setDecision(null)}
      />
    </AdminShell>
  );
}
