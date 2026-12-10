import React, { useCallback, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform,
  KeyboardAvoidingView} from 'react-native';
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

const TITLE_MAX = 30;
const EMPTY_FORM = { title: '', text: '' };

// CRUD iklan_random — kartu iklan acak di beranda (web & app).
export default function AdminIklan() {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [formVisible, setFormVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [picked, setPicked] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/iklan');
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

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
    setPicked(null);
    setFormVisible(true);
  };

  const openEdit = (item) => {
    setForm({ title: item.title || '', text: item.text || '' });
    setEditId(item.id_iklan);
    setPicked(null);
    setFormVisible(true);
  };

  const closeForm = () => {
    if (busy) return;
    setFormVisible(false);
    setPicked(null);
    setForm(EMPTY_FORM);
    setEditId(null);
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAdminToast({
        type: 'error',
        title: 'Izin ditolak',
        message: 'Aktifkan izin galeri untuk memilih gambar iklan.',
      });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (!res.canceled && res.assets?.[0]) setPicked(res.assets[0]);
  };

  const handleSubmit = async () => {
    if (form.title.trim().length < 3) {
      showAdminToast({
        type: 'error',
        title: 'Judul terlalu pendek',
        message: 'Judul iklan minimal 3 karakter.',
      });
      return;
    }
    if (form.title.trim().length > TITLE_MAX) {
      showAdminToast({
        type: 'error',
        title: 'Judul terlalu panjang',
        message: `Judul iklan maksimal ${TITLE_MAX} karakter.`,
      });
      return;
    }
    if (!picked && !editId) {
      showAdminToast({
        type: 'error',
        title: 'Gambar belum dipilih',
        message: 'Iklan baru wajib punya gambar.',
      });
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('text', form.text);
      if (picked) {
        if (Platform.OS === 'web' && picked.file) {
          fd.append('gambar', picked.file);
        } else {
          const ext = picked.uri.split('.').pop()?.toLowerCase() || 'jpg';
          fd.append('gambar', {
            uri: picked.uri,
            name: `iklan-${Date.now()}.${ext}`,
            type: picked.mimeType || 'image/jpeg',
          });
        }
      }

      await adminFetch(editId ? `/api/dashboard/iklan/${editId}` : '/api/dashboard/iklan', {
        method: editId ? 'PUT' : 'POST',
        body: fd,
      });

      showAdminToast({
        type: 'success',
        title: editId ? 'Iklan diperbarui' : 'Iklan ditambahkan',
        message: 'Perubahan langsung tampil di beranda.',
      });
      setFormVisible(false);
      setPicked(null);
      setEditId(null);
      setForm(EMPTY_FORM);
      await load(true);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menyimpan iklan', message: err.message });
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
      await adminFetch(`/api/dashboard/iklan/${id}`, { method: 'DELETE' });
      showAdminToast({ type: 'success', title: 'Iklan dihapus', message: `Iklan #${id} dihapus.` });
      await load(true);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menghapus iklan', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const editItem = editId ? items.find((i) => i.id_iklan === editId) : null;

  return (
    <AdminShell
      title="Iklan Random"
      subtitle={`${items.length} iklan tampil di beranda`}
      rightAction={
        <TouchableOpacity
          onPress={openCreate}
          accessibilityRole="button"
          accessibilityLabel="Tambah iklan"
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 96 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={colors.accent}
          />
        }
      >
        {loading && items.length === 0 ? (
          <SkeletonCardList count={3} rowHeight={110} />
        ) : error && items.length === 0 ? (
          <ErrorState message={error} onRetry={() => load(false)} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="campaign"
            title="Belum ada iklan"
            description="Tambahkan iklan agar kartu promo muncul di beranda web dan aplikasi."
            actionLabel="Tambah Iklan"
            onAction={openCreate}
          />
        ) : (
          items.map((item) => (
            <View
              key={item.id_iklan}
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.md,
                overflow: 'hidden',
              }}
            >
              <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surfaceAlt }}>
                {item.imageUrl ? (
                  <Image
                    source={{ uri: resolveMediaUrl(item.imageUrl) }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <MaterialIcons name="image-not-supported" size={22} color={colors.textMuted} />
                  </View>
                )}
              </View>
              <View style={{ padding: spacing.md, gap: 4 }}>
                <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={3}>
                  {item.text}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: 4 }}>
                  <TouchableOpacity
                    onPress={() => openEdit(item)}
                    accessibilityRole="button"
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingVertical: 6,
                      paddingHorizontal: spacing.md,
                      borderRadius: radius.sm,
                      backgroundColor: colors.surfaceAlt,
                    }}
                  >
                    <MaterialIcons name="edit" size={15} color={colors.accentText} />
                    <Text style={[typography.caption, { color: colors.accentText, fontWeight: '600' }]}>
                      Edit
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setConfirmId(item.id_iklan)}
                    accessibilityRole="button"
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingVertical: 6,
                      paddingHorizontal: spacing.md,
                      borderRadius: radius.sm,
                      backgroundColor: colors.dangerSoft,
                    }}
                  >
                    <MaterialIcons name="delete-outline" size={15} color={colors.danger} />
                    <Text style={[typography.caption, { color: colors.danger, fontWeight: '600' }]}>
                      Hapus
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity
        onPress={openCreate}
        accessibilityRole="button"
        accessibilityLabel="Tambah iklan"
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
        <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>Iklan</Text>
      </TouchableOpacity>

      <Modal visible={formVisible} transparent animationType="fade" onRequestClose={closeForm}>
        <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center' }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ padding: spacing.lg }}
          >
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.lg,
                gap: spacing.sm,
                maxHeight: '90%',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[typography.h2, { color: colors.text }]}>
                  {editId ? `Edit Iklan #${editId}` : 'Iklan Baru'}
                </Text>
                <TouchableOpacity onPress={closeForm} accessibilityRole="button" style={{ padding: 6 }}>
                  <MaterialIcons name="close" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: spacing.sm }}>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Judul (maks {TITLE_MAX} karakter)
                </Text>
                <TextInput
                  value={form.title}
                  onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                  maxLength={TITLE_MAX}
                  placeholder="Judul iklan"
                  placeholderTextColor={colors.textMuted}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    color: colors.text,
                    backgroundColor: colors.surfaceAlt,
                  }}
                />
                <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'right' }]}>
                  {form.title.length}/{TITLE_MAX}
                </Text>

                <Text style={[typography.caption, { color: colors.textMuted }]}>Teks iklan</Text>
                <TextInput
                  value={form.text}
                  onChangeText={(v) => setForm((f) => ({ ...f, text: v }))}
                  multiline
                  placeholder="Deskripsi singkat iklan"
                  placeholderTextColor={colors.textMuted}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    color: colors.text,
                    backgroundColor: colors.surfaceAlt,
                    minHeight: 88,
                    textAlignVertical: 'top',
                  }}
                />

                <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
                  {picked?.uri || editItem?.imageUrl ? (
                    <Image
                      source={{ uri: picked?.uri || resolveMediaUrl(editItem?.imageUrl) }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="contain"
                    />
                  ) : (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                      <MaterialIcons name="image" size={24} color={colors.textMuted} />
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  onPress={pickImage}
                  accessibilityRole="button"
                  style={{
                    minHeight: 44,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <MaterialIcons name="photo-library" size={16} color={colors.text} />
                  <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
                    {picked || editItem?.imageUrl ? 'Ganti Gambar' : 'Pilih Gambar'}
                  </Text>
                </TouchableOpacity>
                {editId ? (
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    Kosongkan pilihan gambar bila tidak ingin mengganti.
                  </Text>
                ) : null}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                <TouchableOpacity
                  onPress={closeForm}
                  disabled={busy}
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
                  <Text style={[typography.body, { color: colors.textSecondary }]}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={busy}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: radius.sm,
                    backgroundColor: colors.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                  }}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.onAccent} />
                  ) : (
                    <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
                      Simpan
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmId !== null}
        title="Hapus iklan?"
        message={`Iklan #${confirmId} akan dihapus dari beranda.`}
        confirmLabel="Hapus"
        destructive
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </AdminShell>
  );
}
