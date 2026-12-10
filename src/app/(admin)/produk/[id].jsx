import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  ActivityIndicator} from 'react-native';
import Text from '../../../components/Text.jsx';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../../components/admin/AdminShell';
import {
  SkeletonCardList,
  ErrorState,
  ConfirmDialog,
} from '../../../components/admin/AdminStates';
import { useAdminTokens } from '../../../theme/tokens';
import { adminFetch, resolveMediaUrl } from '../../../lib/admin-api';
import { formatIdr } from '../../../lib/format';
import { showAdminToast } from '../../../store/admin-toast';

export default function ProductDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stockModal, setStockModal] = useState(false);
  const [deltaStr, setDeltaStr] = useState('1');
  const [stockReason, setStockReason] = useState('');
  const [stockSaving, setStockSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch(`/api/dashboard/produk/${id}`);
      setItem(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleAdjustStock = async () => {
    const delta = parseInt(deltaStr, 10);
    if (!Number.isInteger(delta) || delta === 0) {
      showAdminToast({ type: 'error', title: 'Input tidak valid', message: 'Masukkan perubahan stok selain 0.' });
      return;
    }
    if (stockReason.trim().length < 3) {
      showAdminToast({ type: 'error', title: 'Alasan wajib', message: 'Tulis alasan minimal 3 karakter.' });
      return;
    }

    setStockSaving(true);
    try {
      const res = await adminFetch(`/api/dashboard/produk/${id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ delta, reason: stockReason.trim() }),
      });
      setItem((prev) => (prev ? { ...prev, stok: res.stok } : prev));
      setStockModal(false);
      setStockReason('');
      showAdminToast({ type: 'success', title: 'Stok diperbarui', message: `Stok baru: ${res.stok} unit.` });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal ubah stok', message: err.message });
    } finally {
      setStockSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await adminFetch(`/api/dashboard/produk/${id}`, { method: 'DELETE' });
      setConfirmDelete(false);
      showAdminToast({ type: 'success', title: 'Produk dihapus', message: `${item?.jenis || item?.nama} berhasil dihapus.` });
      router.replace('/(admin)/produk');
    } catch (err) {
      setConfirmDelete(false);
      showAdminToast({ type: 'error', title: 'Tidak dapat menghapus', message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const specs = item
    ? [
        ['Brand', item.nama],
        ['Model', item.jenis],
        ['RAM / ROM', `${item.RAM} GB / ${item.ROM}`],
        ['Prosesor (SoC)', item.SOC],
        ['Jaringan', item.jaringan],
        ['Warna', item.warna],
        ['Kamera Utama', item.main_camera],
        ['Kamera Depan', item.selfie_camera],
        ['Baterai', item.battery],
        ['Pengisian Daya', item.charging],
        ['Sistem Operasi', item.os],
      ]
    : [];

  return (
    <AdminShell title="Detail Produk" subtitle={item?.jenis || 'Informasi Perangkat'} showBack>
      {loading && !item ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={3} rowHeight={110} />
        </View>
      ) : error && !item ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : item ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 48 }}>
          {/* Hero Card */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              alignItems: 'center',
            }}
          >
            {item.imageUrl ? (
              <Image
                source={{ uri: resolveMediaUrl(item.imageUrl) }}
                style={{ width: 160, height: 160, borderRadius: radius.sm, marginBottom: spacing.md }}
                contentFit="contain"
              />
            ) : (
              <View
                style={{
                  width: 160,
                  height: 160,
                  borderRadius: radius.sm,
                  backgroundColor: colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: spacing.md,
                }}
              >
                <MaterialIcons name="smartphone" size={44} color={colors.textMuted} />
              </View>
            )}

            <Text style={[typography.caption, { color: colors.textMuted }]}>{item.nama}</Text>
            <Text style={[typography.h1, { color: colors.text, textAlign: 'center', marginTop: 2 }]}>
              {item.jenis || item.nama}
            </Text>
            <Text
              style={[
                typography.h2,
                typography.tabular,
                { color: colors.accentText, marginTop: spacing.xs },
              ]}
            >
              {formatIdr(item.hargaIdr)}
            </Text>

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <TouchableOpacity
                onPress={() => setStockModal(true)}
                accessibilityRole="button"
                style={{
                  minHeight: 44,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.sm,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.xs,
                }}
              >
                <MaterialIcons name="inventory" size={18} color={colors.text} />
                <Text style={[typography.caption, typography.tabular, { color: colors.text, fontWeight: '700' }]}>
                  Stok: {item.stok} (Ubah)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Aksi */}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TouchableOpacity
              onPress={() => router.push(`/(admin)/edit-product?id=${item.id_produk}`)}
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
              <MaterialIcons name="edit" size={18} color={colors.onAccent} />
              <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>Ubah</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push(`/(admin)/add-product?duplicateId=${item.id_produk}`)}
              accessibilityRole="button"
              style={{
                flex: 1,
                minHeight: 44,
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
              <MaterialIcons name="content-copy" size={18} color={colors.text} />
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>Duplikat</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setConfirmDelete(true)}
              accessibilityRole="button"
              style={{
                minWidth: 48,
                minHeight: 44,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.danger,
                backgroundColor: colors.dangerSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="delete-outline" size={20} color={colors.danger} />
            </TouchableOpacity>
          </View>

          {/* Spesifikasi */}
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
              Spesifikasi Lengkap
            </Text>
            {specs.map(([label, val]) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: spacing.sm,
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                  gap: spacing.md,
                }}
              >
                <Text style={[typography.caption, { color: colors.textMuted }]}>{label}</Text>
                <Text style={[typography.body, { color: colors.text, textAlign: 'right', flex: 1 }]}>
                  {val || '-'}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}

      {/* Modal Penyesuaian Stok Cepat */}
      <Modal visible={stockModal} transparent animationType="fade" onRequestClose={() => setStockModal(false)}>
        <Pressable
          onPress={() => setStockModal(false)}
          style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.lg }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.xl,
            }}
          >
            <Text style={[typography.h2, { color: colors.text }]}>Sesuaikan Stok</Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
              Stok saat ini: {item?.stok} unit. Gunakan angka negatif untuk mengurangi (mis. -2).
            </Text>

            <TextInput
              value={deltaStr}
              onChangeText={setDeltaStr}
              keyboardType="numbers-and-punctuation"
              placeholder="Contoh: 5 atau -2"
              placeholderTextColor={colors.textMuted}
              style={[
                typography.body,
                {
                  marginTop: spacing.md,
                  minHeight: 44,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                  color: colors.text,
                },
              ]}
            />

            <TextInput
              value={stockReason}
              onChangeText={setStockReason}
              placeholder="Alasan wajib (mis. Restock supplier / Barang rusak)"
              placeholderTextColor={colors.textMuted}
              style={[
                typography.body,
                {
                  marginTop: spacing.sm,
                  minHeight: 44,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                  color: colors.text,
                },
              ]}
            />

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              <TouchableOpacity
                onPress={() => setStockModal(false)}
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAdjustStock}
                disabled={stockSaving}
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: radius.sm,
                  backgroundColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {stockSaving ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirmDelete}
        title={`Hapus "${item?.jenis || item?.nama}"?`}
        message="Produk yang sudah pernah masuk transaksi tidak bisa dihapus permanen demi integritas riwayat pesanan."
        confirmLabel="Hapus"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </AdminShell>
  );
}
