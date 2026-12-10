import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator} from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import { SkeletonCardList, ErrorState } from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch } from '../../lib/admin-api';
import { formatIdr } from '../../lib/format';
import { showAdminToast } from '../../store/admin-toast';

export default function AddInvoice() {
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState('Process');
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch('/api/dashboard/produk?paginated=1&compact=1&limit=50');
      setProducts(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const selectedProduct = products.find((p) => p.id_produk === selectedId) || null;

  const handleCreate = async () => {
    if (!selectedProduct) {
      showAdminToast({ type: 'error', title: 'Pilih produk', message: 'Pilih salah satu produk terlebih dahulu.' });
      return;
    }
    if (Number(selectedProduct.stok) < 1) {
      showAdminToast({ type: 'error', title: 'Stok habis', message: 'Produk yang dipilih stoknya 0.' });
      return;
    }
    if (customerName.trim().length < 2 || contact.trim().length < 4 || address.trim().length < 5) {
      showAdminToast({
        type: 'error',
        title: 'Data belum lengkap',
        message: 'Isi nama, kontak, dan alamat pelanggan dengan lengkap.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminFetch('/api/dashboard/invoice', {
        method: 'POST',
        body: JSON.stringify({
          id_produk: selectedProduct.id_produk,
          customer_name: customerName.trim(),
          contact: contact.trim(),
          address: address.trim(),
          status,
        }),
      });
      showAdminToast({
        type: 'success',
        title: 'Transaksi dibuat',
        message: `Kode ${res.kode_transaksi} berhasil disimpan.`,
      });
      router.replace(`/(admin)/invoice/${res.id_transaksi}`);
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal membuat transaksi', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="Transaksi Manual" subtitle="Buat pesanan & kurangi stok otomatis" showBack>
      {loading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} />
        </View>
      ) : error ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={loadProducts} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 48 }}
        >
          {/* Pilih Produk */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              gap: spacing.sm,
            }}
          >
            <Text style={[typography.h2, { color: colors.text }]}>1. Pilih Produk</Text>
            <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
              <View style={{ gap: spacing.xs }}>
                {products.map((p) => {
                  const active = p.id_produk === selectedId;
                  const out = Number(p.stok) < 1;
                  return (
                    <TouchableOpacity
                      key={p.id_produk}
                      disabled={out}
                      onPress={() => setSelectedId(p.id_produk)}
                      style={{
                        minHeight: 48,
                        padding: spacing.md,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                        opacity: out ? 0.45 : 1,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <View style={{ flex: 1, marginRight: spacing.sm }}>
                        <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]} numberOfLines={1}>
                          {p.jenis || p.nama}
                        </Text>
                        <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
                          Stok: {p.stok} · {formatIdr(p.hargaIdr)}
                        </Text>
                      </View>
                      {active ? <MaterialIcons name="check-circle" size={20} color={colors.accent} /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Data Pelanggan */}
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
            <Text style={[typography.h2, { color: colors.text }]}>2. Data Pelanggan</Text>
            <TextInput
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Nama Lengkap Pelanggan *"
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
            <TextInput
              value={contact}
              onChangeText={setContact}
              placeholder="Nomor HP atau Email *"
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
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder="Alamat Pengiriman Lengkap *"
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                typography.body,
                {
                  minHeight: 72,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  padding: spacing.md,
                  color: colors.text,
                  textAlignVertical: 'top',
                },
              ]}
            />

            <Text style={[typography.caption, { color: colors.textSecondary }]}>Status Awal</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {[
                { key: 'Process', label: 'Sudah Dibayar (Diproses)' },
                { key: 'Pending', label: 'Menunggu Bayar (Pending)' },
              ].map((s) => {
                const active = status === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    onPress={() => setStatus(s.key)}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: radius.sm,
                      borderWidth: 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: spacing.sm,
                    }}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: active ? colors.accentText : colors.text, fontWeight: '600', textAlign: 'center' },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Ringkasan Total */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Total Tagihan</Text>
              <Text style={[typography.h1, typography.tabular, { color: colors.text }]}>
                {formatIdr(selectedProduct?.hargaIdr || 0)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleCreate}
              disabled={submitting}
              style={{
                minHeight: 46,
                paddingHorizontal: spacing.xl,
                borderRadius: radius.sm,
                backgroundColor: colors.accent,
                opacity: submitting ? 0.6 : 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
                  Simpan Order
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </AdminShell>
  );
}
