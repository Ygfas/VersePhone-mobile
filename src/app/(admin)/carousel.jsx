import React, { useCallback, useState } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform} from 'react-native';
import Text from '../../components/Text.jsx';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  SkeletonCardList,
  EmptyState,
  ErrorState,
  ConfirmDialog,
} from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch, resolveMediaUrl } from '../../lib/admin-api';
import { showAdminToast } from '../../store/admin-toast';

// CRUD slide carousel beranda. Tabel `carousel` hanya berisi gambar, jadi
// "tambah" = pilih gambar lalu unggah, "edit" = ganti gambar.
export default function AdminCarousel() {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/carousel');
      setItems(Array.isArray(res) ? res : []);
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

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAdminToast({
        type: 'error',
        title: 'Izin ditolak',
        message: 'Aktifkan izin galeri untuk memilih gambar slide.',
      });
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    return res.assets[0];
  };

  const buildFormData = (asset) => {
    const fd = new FormData();
    if (Platform.OS === 'web' && asset.file) {
      fd.append('gambar', asset.file);
    } else {
      const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
      fd.append('gambar', {
        uri: asset.uri,
        name: `carousel-${Date.now()}.${ext}`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
    return fd;
  };

  const handleCreate = async () => {
    const asset = await pickImage();
    if (!asset) return;
    setBusy(true);
    try {
      await adminFetch('/api/dashboard/carousel', {
        method: 'POST',
        body: buildFormData(asset),
      });
      showAdminToast({
        type: 'success',
        title: 'Slide ditambahkan',
        message: 'Gambar baru masuk ke carousel beranda.',
      });
      await load(true);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menambah slide', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleReplace = async (id) => {
    const asset = await pickImage();
    if (!asset) return;
    setBusy(true);
    try {
      await adminFetch(`/api/dashboard/carousel/${id}`, {
        method: 'PUT',
        body: buildFormData(asset),
      });
      showAdminToast({
        type: 'success',
        title: 'Gambar diganti',
        message: `Slide #${id} diperbarui.`,
      });
      await load(true);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal mengganti gambar', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const id = confirmId;
    setConfirmId(null);
    if (!id) return;
    setBusy(true);
    try {
      await adminFetch(`/api/dashboard/carousel/${id}`, { method: 'DELETE' });
      showAdminToast({ type: 'success', title: 'Slide dihapus', message: `Slide #${id} dihapus.` });
      await load(true);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menghapus slide', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const renderItem = ({ item }) => (
    <View
      style={{
        width: '48%',
        flexGrow: 1,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        overflow: 'hidden',
        marginBottom: spacing.md,
      }}
    >
      <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surfaceAlt }}>
        {item.imageUrl ? (
          <Image
            source={{ uri: resolveMediaUrl(item.imageUrl) }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="image-not-supported" size={22} color={colors.textMuted} />
          </View>
        )}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.sm,
          paddingVertical: 6,
        }}
      >
        <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
          Slide #{item.id}
        </Text>
        <View style={{ flexDirection: 'row', gap: 2 }}>
          <TouchableOpacity
            onPress={() => handleReplace(item.id)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`Ganti gambar slide ${item.id}`}
            style={{ padding: 6 }}
          >
            <MaterialIcons name="edit" size={16} color={colors.accentText} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setConfirmId(item.id)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`Hapus slide ${item.id}`}
            style={{ padding: 6 }}
          >
            <MaterialIcons name="delete-outline" size={16} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <AdminShell
      title="Carousel Beranda"
      subtitle={`${items.length} slide aktif`}
      rightAction={
        <TouchableOpacity
          onPress={handleCreate}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Tambah slide carousel"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      {loading && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} rowHeight={120} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 96 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="view-carousel"
              title="Belum ada slide"
              description="Tambah gambar agar banner carousel muncul di beranda aplikasi."
              actionLabel="Tambah Slide"
              onAction={handleCreate}
            />
          }
        />
      )}

      <TouchableOpacity
        onPress={handleCreate}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="Tambah slide"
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
        {busy ? (
          <ActivityIndicator size="small" color={colors.onAccent} />
        ) : (
          <>
            <MaterialIcons name="add" size={20} color={colors.onAccent} />
            <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
              Slide
            </Text>
          </>
        )}
      </TouchableOpacity>

      <ConfirmDialog
        visible={confirmId !== null}
        title="Hapus slide?"
        message={`Slide #${confirmId} akan dihapus dari carousel beranda.`}
        confirmLabel="Hapus"
        destructive
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </AdminShell>
  );
}
