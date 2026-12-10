import React, { useCallback, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator} from 'react-native';
import Text from '../../components/Text.jsx';
import { useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import { ConfirmDialog } from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { showAdminToast } from '../../store/admin-toast';

const PRESETS = [
  { label: 'Pengumuman', title: 'Pengumuman', body: 'Ada informasi baru dari VersePhone. Ketuk untuk melihat detailnya.' },
  { label: 'Update app', title: 'Update tersedia', body: 'Versi terbaru VersePhone sudah rilis. Perbarui app supaya tetap lancar.' },
  { label: 'Maintenance', title: 'Maintenance terjadwal', body: 'Layanan sedang dalam perawatan. Kami kembali normal dalam waktu dekat.' },
  { label: 'Promo', title: 'Promo spesial hari ini', body: 'Diskon menarik untuk produk pilihan. Cek sekarang sebelum kehabisan!' },
];

const TARGETS = [
  { value: '/', label: 'Beranda' },
  { value: '/notifikasi', label: 'Notifikasi' },
  { value: '/cart', label: 'Keranjang' },
  { value: '/history', label: 'Riwayat' },
];

export default function AdminKirimNotifikasi() {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [route, setRoute] = useState('/notifikasi');
  const [devices, setDevices] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const loadDevices = useCallback(async () => {
    try {
      const res = await adminFetch('/api/push/send');
      setDevices(Number(res.devices || 0));
    } catch {
      setDevices(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDevices();
    }, [loadDevices])
  );

  const askSend = () => {
    if (!title.trim() || !body.trim()) {
      showAdminToast({ type: 'error', title: 'Belum lengkap', message: 'Judul dan pesan wajib diisi.' });
      return;
    }
    setConfirming(true);
  };

  const send = async () => {
    setConfirming(false);
    setSending(true);
    try {
      const res = await adminFetch('/api/push/send', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), body: body.trim(), route }),
      });
      setDevices(Number(res.devices || 0) - Number(res.removed || 0));
      showAdminToast({
        type: 'success',
        title: res.devices > 0 ? `Terkirim ke ${res.sent} dari ${res.devices} HP` : 'Pengumuman tersimpan',
        message:
          res.devices > 0
            ? res.failed > 0
              ? `${res.failed} gagal. ${(res.errors || []).join(', ')}`
              : 'Notifikasi sudah dikirim ke HP pelanggan.'
            : 'Belum ada HP dengan izin notifikasi — pengumuman tetap tampil di daftar notifikasi app.',
      });
      setTitle('');
      setBody('');
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal mengirim', message: err.message });
    } finally {
      setSending(false);
    }
  };

  const inputStyle = {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    ...typography.body,
  };

  return (
    <AdminShell title="Buat Notifikasi" subtitle="Pengumuman & push notification ke pelanggan">
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }}>
        {/* Jumlah HP terdaftar */}
        <TouchableOpacity
          onPress={loadDevices}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            alignSelf: 'flex-start',
          }}
        >
          <MaterialIcons name="smartphone" size={14} color={colors.textMuted} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {devices === null ? 'Gagal memuat jumlah HP' : `${devices} HP terdaftar`}
          </Text>
          <MaterialIcons name="refresh" size={14} color={colors.textMuted} />
        </TouchableOpacity>

        {devices === 0 && (
          <View
            style={{
              padding: spacing.md,
              borderRadius: radius.sm,
              backgroundColor: colors.warningSoft,
              gap: spacing.xs,
            }}
          >
            <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
              Belum ada HP terdaftar
            </Text>
            <Text style={[typography.caption, { color: colors.warning }]}>
              Token push hanya bisa didaftarkan oleh app APK dev build, bukan Expo Go. Pengumuman
              yang dikirim tetap tampil di daftar notifikasi dalam app semua pelanggan.
            </Text>
          </View>
        )}

        {/* Preset cepat */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {PRESETS.map((p) => (
            <TouchableOpacity
              key={p.label}
              onPress={() => {
                setTitle(p.title);
                setBody(p.body);
              }}
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              }}
            >
              <Text style={[typography.caption, { color: colors.textSecondary }]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form */}
        <View style={{ gap: spacing.md }}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Judul</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              maxLength={80}
              placeholder="Contoh: Maintenance malam ini"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'right' }]}>
              {title.length}/80
            </Text>
          </View>

          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Pesan</Text>
            <TextInput
              value={body}
              onChangeText={setBody}
              maxLength={220}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Tulis pemberitahuan singkat..."
              placeholderTextColor={colors.textMuted}
              style={{ ...inputStyle, minHeight: 96 }}
            />
            <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'right' }]}>
              {body.length}/220
            </Text>
          </View>

          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Dibuka ke halaman</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs }}>
              {TARGETS.map((t) => {
                const active = route === t.value;
                return (
                  <TouchableOpacity
                    key={t.value}
                    onPress={() => setRoute(t.value)}
                    style={{
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      borderRadius: radius.sm,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accentSoft : colors.surface,
                    }}
                  >
                    <Text style={[typography.caption, { color: active ? colors.accentText : colors.textSecondary }]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={askSend}
          disabled={sending}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.md,
            borderRadius: radius.sm,
            backgroundColor: colors.accent,
            opacity: sending ? 0.6 : 1,
          }}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <MaterialIcons name="send" size={16} color={colors.onAccent} />
          )}
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
            {sending ? 'Mengirim...' : 'Kirim ke semua HP'}
          </Text>
        </TouchableOpacity>

        <Text style={[typography.caption, { color: colors.textMuted }]}>
          Notifikasi muncul sebagai banner walau app ditutup. HP harus sudah pakai APK yang
          mengizinkan notifikasi (token terdaftar).
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={confirming}
        title="Kirim notifikasi sekarang?"
        message={`Pesan akan muncul di ${devices ?? 0} HP pelanggan. Tidak bisa dibatalkan.`}
        confirmLabel="Kirim"
        loading={sending}
        onConfirm={send}
        onCancel={() => setConfirming(false)}
      />
    </AdminShell>
  );
}
