import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  ActivityIndicator} from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import { SkeletonCardList, ErrorState, ConfirmDialog } from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { useThemeMode, setDarkMode } from '../../store/theme-store';
import { useAuth, logout } from '../../store/auth';
import { showAdminToast } from '../../store/admin-toast';

export default function AdminPengaturan() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { user } = useAuth();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [storeName, setStoreName] = useState('VersePhone Store');
  const [storeAddress, setStoreAddress] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [receiptWidth, setReceiptWidth] = useState(58);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await adminFetch('/api/dashboard/settings');
      if (s) {
        setStoreName(s.store_name || 'VersePhone Store');
        setStoreAddress(s.store_address || '');
        setStorePhone(s.store_phone || '');
        setReceiptFooter(s.receipt_footer || '');
        setReceiptWidth(Number(s.receipt_width_mm) === 80 ? 80 : 58);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleSave = async () => {
    if (storeName.trim().length < 2) {
      showAdminToast({ type: 'error', title: 'Nama toko wajib', message: 'Minimal 2 karakter.' });
      return;
    }
    setSaving(true);
    try {
      await adminFetch('/api/dashboard/settings', {
        method: 'PUT',
        body: JSON.stringify({
          store_name: storeName.trim(),
          store_address: storeAddress.trim(),
          store_phone: storePhone.trim(),
          receipt_footer: receiptFooter.trim(),
          receipt_width_mm: receiptWidth,
        }),
      });
      showAdminToast({
        type: 'success',
        title: 'Pengaturan disimpan',
        message: 'Data toko & templat struk telah diperbarui.',
      });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menyimpan', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Pengaturan" subtitle="Toko, Struk & Tampilan">
      {loading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={3} />
        </View>
      ) : error ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 48 }}
        >
          {/* Profil Admin */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={[typography.h2, { color: colors.text }]}>{user?.username || 'Admin'}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                {user?.email || '-'} · Role: {user?.role || 'admin'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.navigate('/(tabs)')}
              style={{
                minHeight: 40,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.caption, { color: colors.accentText, fontWeight: '700' }]}>
                Mode Toko
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tema */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <MaterialIcons name="dark-mode" size={22} color={colors.accentText} />
              <View>
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                  Mode Gelap
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Sinkron antara dashboard admin & halaman user
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={setDarkMode}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Pengaturan Struk & Toko */}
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
            <Text style={[typography.h2, { color: colors.text }]}>Identitas Toko & Struk</Text>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 4 }]}>
                Nama Toko *
              </Text>
              <TextInput
                value={storeName}
                onChangeText={setStoreName}
                placeholder="VersePhone Store"
                placeholderTextColor={colors.textMuted}
                style={[
                  typography.body,
                  {
                    minHeight: 44,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 4 }]}>
                Telepon Toko
              </Text>
              <TextInput
                value={storePhone}
                onChangeText={setStorePhone}
                placeholder="0812-xxxx-xxxx"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                style={[
                  typography.body,
                  {
                    minHeight: 44,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 4 }]}>
                Alamat Toko
              </Text>
              <TextInput
                value={storeAddress}
                onChangeText={setStoreAddress}
                placeholder="Alamat lengkap untuk header struk & invoice"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  typography.body,
                  {
                    minHeight: 68,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    padding: spacing.md,
                    color: colors.text,
                    textAlignVertical: 'top',
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 4 }]}>
                Teks Kaki Struk
              </Text>
              <TextInput
                value={receiptFooter}
                onChangeText={setReceiptFooter}
                placeholder="Catatan garansi atau ucapan terima kasih"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  typography.body,
                  {
                    minHeight: 68,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    padding: spacing.md,
                    color: colors.text,
                    textAlignVertical: 'top',
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 6 }]}>
                Lebar Kertas Struk
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {[58, 80].map((w) => {
                  const active = receiptWidth === w;
                  return (
                    <TouchableOpacity
                      key={w}
                      onPress={() => setReceiptWidth(w)}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={[
                          typography.body,
                          typography.tabular,
                          { color: active ? colors.accentText : colors.text, fontWeight: '600' },
                        ]}
                      >
                        {w} mm
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={{
                minHeight: 48,
                borderRadius: radius.sm,
                backgroundColor: colors.accent,
                opacity: saving ? 0.6 : 1,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: spacing.xs,
              }}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
                  Simpan Pengaturan
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => setConfirmLogout(true)}
            style={{
              minHeight: 48,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.danger,
              backgroundColor: colors.dangerSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[typography.body, { color: colors.danger, fontWeight: '700' }]}>
              Keluar dari Akun Admin
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <ConfirmDialog
        visible={confirmLogout}
        title="Keluar dari Akun Admin?"
        message="Sesi login Anda di perangkat ini akan dihapus."
        confirmLabel="Keluar"
        destructive
        onConfirm={async () => {
          setConfirmLogout(false);
          await logout();
          router.replace('/login');
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </AdminShell>
  );
}
