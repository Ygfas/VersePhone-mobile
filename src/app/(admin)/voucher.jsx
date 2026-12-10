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
  Platform} from 'react-native';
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

const TIPE_OPTIONS = [
  { key: 'nominal', label: 'Nominal (Rp)' },
  { key: 'persen', label: 'Persen (%)' },
  { key: 'ongkir', label: 'Gratis ongkir' },
];

const todayYmd = () => new Date().toISOString().slice(0, 10);
const plusDaysYmd = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const EMPTY_FORM = () => ({
  kode: '',
  tipe: 'nominal',
  nilai: '',
  min_belanja: '',
  maks_diskon: '',
  mulai: todayYmd(),
  berakhir: plusDaysYmd(30),
  kuota: '',
  reset_harian: false,
  aktif: true,
});

const rupiah = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

function tipeLabel(v) {
  if (v.tipe === 'persen') return `${Number(v.nilai)}%`;
  if (v.tipe === 'ongkir') return 'Gratis ongkir';
  return rupiah(v.nilai);
}

// CRUD voucher: potongan harga (nominal/persen) atau gratis ongkir.
export default function AdminVoucher() {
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
      const res = await adminFetch('/api/dashboard/voucher');
      setItems(Array.isArray(res.items) ? res.items : []);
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

  const openEdit = (v) => {
    setForm({
      kode: v.kode || '',
      tipe: v.tipe || 'nominal',
      nilai: String(v.nilai ?? ''),
      min_belanja: String(v.min_belanja ?? ''),
      maks_diskon: v.maks_diskon == null ? '' : String(v.maks_diskon),
      mulai: v.mulai || todayYmd(),
      berakhir: v.berakhir || plusDaysYmd(30),
      kuota: v.kuota == null ? '' : String(v.kuota),
      reset_harian: Boolean(v.reset_harian),
      aktif: Boolean(v.aktif),
    });
    setEditId(v.id_voucher);
    setFormError('');
    setFormVisible(true);
  };

  const handleSave = async () => {
    setFormError('');
    setBusy(true);
    const body = {
      kode: form.kode.trim().toUpperCase(),
      tipe: form.tipe,
      nilai: form.tipe === 'ongkir' ? 0 : Number(form.nilai),
      min_belanja: form.min_belanja === '' ? 0 : Number(form.min_belanja),
      maks_diskon: form.tipe !== 'nominal' && form.maks_diskon !== '' ? Number(form.maks_diskon) : null,
      mulai: form.mulai,
      berakhir: form.berakhir,
      kuota: form.kuota === '' ? null : Number(form.kuota),
      reset_harian: form.reset_harian,
      aktif: form.aktif,
    };
    try {
      await adminFetch(editId ? `/api/dashboard/voucher/${editId}` : '/api/dashboard/voucher', {
        method: editId ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });
      setFormVisible(false);
      showAdminToast({ type: 'success', title: editId ? 'Voucher diperbarui' : 'Voucher dibuat' });
      load(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleAktif = async (v) => {
    try {
      await adminFetch(`/api/dashboard/voucher/${v.id_voucher}`, {
        method: 'PATCH',
        body: JSON.stringify({ aktif: !v.aktif }),
      });
      load(false);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal mengubah status', message: err.message });
    }
  };

  const handleDelete = async () => {
    const id = confirmId;
    setConfirmId(null);
    if (!id) return;
    try {
      await adminFetch(`/api/dashboard/voucher/${id}`, { method: 'DELETE' });
      showAdminToast({ type: 'success', title: 'Voucher dihapus' });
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
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.md,
          minHeight: 44,
          color: colors.text,
          fontSize: 14,
        }}
        {...extra}
      />
    </View>
  );

  const toggle = (label, key) => (
    <TouchableOpacity
      onPress={() => setForm((f) => ({ ...f, [key]: !f[key] }))}
      accessibilityRole="switch"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}
    >
      <MaterialIcons
        name={form[key] ? 'check-box' : 'check-box-outline-blank'}
        size={22}
        color={form[key] ? colors.accent : colors.textMuted}
      />
      <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <AdminShell
      title="Voucher"
      subtitle={`${items.length} voucher`}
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
              icon="local-offer"
              title="Belum ada voucher"
              description="Buat voucher potongan harga atau gratis ongkir untuk pelanggan."
              actionLabel="Tambah Voucher"
              onAction={openCreate}
            />
          ) : (
            items.map((v) => (
              <View
                key={v.id_voucher}
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Text style={[typography.h2, { color: colors.text }]}>{v.kode}</Text>
                  <View
                    style={{
                      backgroundColor: v.aktif ? colors.successSoft : colors.dangerSoft,
                      borderRadius: radius.sm,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={[typography.caption, { color: v.aktif ? colors.success : colors.danger }]}>
                      {v.aktif ? 'Aktif' : 'Nonaktif'}
                    </Text>
                  </View>
                </View>
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  {tipeLabel(v)}
                  {v.min_belanja > 0 ? ` · min ${rupiah(v.min_belanja)}` : ''}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {v.mulai} s.d. {v.berakhir}
                  {v.reset_harian ? ' · reset harian' : ''}
                  {v.kuota != null ? ` · kuota ${v.terpakai}/${v.kuota}` : ''}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
                  <TouchableOpacity onPress={() => openEdit(v)} style={{ padding: 8 }}>
                    <MaterialIcons name="edit" size={18} color={colors.accentText} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => toggleAktif(v)} style={{ padding: 8 }}>
                    <MaterialIcons
                      name="power-settings-new"
                      size={18}
                      color={v.aktif ? colors.textMuted : colors.success}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setConfirmId(v.id_voucher)} style={{ padding: 8 }}>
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
              {editId ? 'Edit Voucher' : 'Tambah Voucher'}
            </Text>
            <TouchableOpacity onPress={() => setFormVisible(false)} style={{ padding: 6 }}>
              <MaterialIcons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
            {field('Kode Voucher', 'kode', { autoCapitalize: 'characters', placeholder: 'HEMAT10' })}

            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 6 }]}>
              Tipe
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
              {TIPE_OPTIONS.map((t) => {
                const active = form.tipe === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() =>
                      setForm((f) => ({
                        ...f,
                        tipe: t.key,
                        reset_harian: t.key === 'ongkir' ? true : f.reset_harian,
                      }))
                    }
                    style={{
                      paddingHorizontal: spacing.md,
                      minHeight: 36,
                      justifyContent: 'center',
                      borderRadius: radius.sm,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accentSoft : colors.surface,
                    }}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: active ? colors.accentText : colors.textSecondary, fontWeight: '600' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {form.tipe !== 'ongkir'
              ? field(form.tipe === 'persen' ? 'Nilai (%)' : 'Nilai (Rp)', 'nilai', {
                  keyboardType: 'numeric',
                  placeholder: form.tipe === 'persen' ? '10' : '25000',
                })
              : null}

            {field('Min Belanja (Rp)', 'min_belanja', { keyboardType: 'numeric', placeholder: '0' })}
            {form.tipe !== 'nominal'
              ? field('Maks Diskon (opsional)', 'maks_diskon', { keyboardType: 'numeric', placeholder: 'Tanpa batas' })
              : null}
            {field('Mulai (YYYY-MM-DD)', 'mulai', { placeholder: todayYmd() })}
            {field('Berakhir (YYYY-MM-DD)', 'berakhir', { placeholder: plusDaysYmd(30) })}
            {field('Kuota (opsional)', 'kuota', { keyboardType: 'numeric', placeholder: 'Tanpa batas' })}

            {toggle('Reset harian — tiap pelanggan bisa pakai sekali per hari', 'reset_harian')}
            {toggle('Aktif', 'aktif')}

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
        title="Hapus voucher?"
        message="Voucher yang dihapus tidak bisa dipakai pelanggan lagi."
        confirmLabel="Hapus"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </AdminShell>
  );
}
