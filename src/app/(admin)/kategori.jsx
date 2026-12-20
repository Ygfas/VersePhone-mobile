import React, { useCallback, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Text from '../../components/Text.jsx';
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
import { adminFetch } from '../../lib/admin-api';
import { showAdminToast } from '../../store/admin-toast';

const EMPTY_FORM = () => ({ nama: '', deskripsi: '' });

// CRUD kategori produk (Handphone, Aksesoris, Alat Elektronik, dll).
export default function AdminKategori() {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [formVisible, setFormVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM());
  const [formError, setFormError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/kategori');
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
    setForm(EMPTY_FORM());
    setEditId(null);
    setFormError('');
    setFormVisible(true);
  };

  const openEdit = (k) => {
    setForm({ nama: k.nama || '', deskripsi: k.deskripsi || '' });
    setEditId(k.id_kategori);
    setFormError('');
    setFormVisible(true);
  };

  const handleSave = async () => {
    setFormError('');
    setBusy(true);
    try {
      await adminFetch(editId ? `/api/dashboard/kategori/${editId}` : '/api/dashboard/kategori', {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify({ nama: form.nama, deskripsi: form.deskripsi }),
      });
      setFormVisible(false);
      showAdminToast({ type: 'success', title: editId ? 'Kategori diperbarui' : 'Kategori dibuat' });
      load(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const id = confirmId;
    setConfirmId(null);
    if (!id) return;
    try {
      await adminFetch(`/api/dashboard/kategori/${id}`, { method: 'DELETE' });
      showAdminToast({ type: 'success', title: 'Kategori dihapus' });
      load(false);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menghapus', message: err.message });
    }
  };

  const field = (label, key, extra = {}) => (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 4 }]}>
        {label}
      </Text>
      <TextInput
        value={form[key]}
        onChangeText={(t) => setForm((f) => ({ ...f, [key]: t }))}
        placeholderTextColor={colors.textMuted}
        multiline={key === 'deskripsi'}
        textAlignVertical={key === 'deskripsi' ? 'top' : 'center'}
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          minHeight: key === 'deskripsi' ? 90 : 44,
          color: colors.text,
          fontSize: 14,
        }}
        {...extra}
      />
    </View>
  );

  return (
    <AdminShell
      title="Kategori Produk"
      subtitle={`${items.length} kategori`}
      rightAction={
        <TouchableOpacity onPress={openCreate} accessibilityRole="button" style={{ padding: 8 }}>
          <MaterialIcons name="add" size={24} color={colors.accentText} />
        </TouchableOpacity>
      }
    >
      {loading && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} rowHeight={90} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={() => load(false)} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: 32 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.accent} />
          }
        >
          {items.length === 0 ? (
            <EmptyState
              icon="category"
              title="Belum ada kategori"
              description="Tambahkan kategori produk seperti Handphone, Aksesoris, atau Alat Elektronik."
              actionLabel="Tambah Kategori"
              onAction={openCreate}
            />
          ) : (
            items.map((k) => (
              <View
                key={k.id_kategori}
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[typography.h2, { color: colors.text }]}>{k.nama}</Text>
                  <View
                    style={{
                      backgroundColor: colors.accentSoft,
                      borderRadius: radius.sm,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={[typography.caption, { color: colors.accentText }]}>
                      {k.jumlah_produk} produk
                    </Text>
                  </View>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted }]}>/{k.slug}</Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  {k.deskripsi || '-'}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <TouchableOpacity onPress={() => openEdit(k)} style={{ padding: 8 }}>
                    <MaterialIcons name="edit" size={18} color={colors.accentText} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setConfirmId(k.id_kategori)} style={{ padding: 8 }}>
                    <MaterialIcons name="delete-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={formVisible} animationType="slide" onRequestClose={() => setFormVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: colors.background }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: spacing.lg,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <Text style={[typography.h2, { color: colors.text, flex: 1 }]}>
              {editId ? 'Edit Kategori' : 'Tambah Kategori'}
            </Text>
            <TouchableOpacity onPress={() => setFormVisible(false)} style={{ padding: 6 }}>
              <MaterialIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
            {field('Nama Kategori', 'nama', { placeholder: 'Contoh: Aksesoris' })}
            {field('Deskripsi (opsional)', 'deskripsi', { placeholder: 'Keterangan singkat kategori' })}

            {formError ? (
              <Text style={[typography.caption, { color: colors.danger, marginBottom: spacing.md }]}>
                {formError}
              </Text>
            ) : null}

            <TouchableOpacity
              onPress={handleSave}
              disabled={busy}
              style={{
                backgroundColor: colors.accent,
                borderRadius: radius.md,
                minHeight: 48,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy ? (
                <ActivityIndicator color={colors.onAccent} />
              ) : (
                <Text style={{ color: colors.onAccent, fontWeight: '700' }}>Simpan</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={confirmId != null}
        title="Hapus kategori?"
        message="Kategori hanya bisa dihapus jika tidak dipakai produk mana pun."
        confirmLabel="Hapus"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </AdminShell>
  );
}
