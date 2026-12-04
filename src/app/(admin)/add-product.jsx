import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AdminShell } from '../../components/admin/AdminShell';
import { ProductForm } from '../../components/admin/ProductForm';
import { SkeletonCardList } from '../../components/admin/AdminStates';
import { adminFetch } from '../../lib/admin-api';
import { useAdminTokens } from '../../theme/tokens';
import { showAdminToast } from '../../store/admin-toast';

export default function AddProduct() {
  const { duplicateId } = useLocalSearchParams();
  const router = useRouter();
  const { spacing } = useAdminTokens();

  const [initial, setInitial] = useState(null);
  const [loading, setLoading] = useState(Boolean(duplicateId));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!duplicateId) return;
    let active = true;
    adminFetch(`/api/dashboard/produk/${duplicateId}`)
      .then((res) => {
        if (active) {
          setInitial({
            ...res,
            jenis: res.jenis ? `${res.jenis} (Salinan)` : '',
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [duplicateId]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await adminFetch('/api/dashboard/produk', {
        method: 'POST',
        body: formData,
      });
      showAdminToast({
        type: 'success',
        title: 'Produk ditambahkan',
        message: 'Produk baru berhasil disimpan ke katalog.',
      });
      router.back();
    } catch (err) {
      showAdminToast({
        type: 'error',
        title: 'Gagal menambah produk',
        message: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      title={duplicateId ? 'Duplikat Produk' : 'Tambah Produk'}
      subtitle="Lengkapi detail smartphone"
      showBack
    >
      {loading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} />
        </View>
      ) : (
        <ProductForm
          initialValues={initial || {}}
          submitLabel="Simpan Produk"
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      )}
    </AdminShell>
  );
}
