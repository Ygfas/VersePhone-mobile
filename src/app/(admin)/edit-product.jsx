import React, { useEffect, useState, useCallback } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AdminShell } from '../../components/admin/AdminShell';
import { ProductForm } from '../../components/admin/ProductForm';
import { SkeletonCardList, ErrorState } from '../../components/admin/AdminStates';
import { adminFetch } from '../../lib/admin-api';
import { useAdminTokens } from '../../theme/tokens';
import { showAdminToast } from '../../store/admin-toast';

export default function EditProduct() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { spacing } = useAdminTokens();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setError('ID produk tidak ditemukan.');
      setLoading(false);
      return;
    }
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

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await adminFetch(`/api/dashboard/produk/${id}`, {
        method: 'PUT',
        body: formData,
      });
      showAdminToast({
        type: 'success',
        title: 'Perubahan disimpan',
        message: 'Data produk berhasil diperbarui.',
      });
      router.back();
    } catch (err) {
      showAdminToast({
        type: 'error',
        title: 'Gagal menyimpan perubahan',
        message: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="Ubah Produk" subtitle={item?.jenis || 'Perbarui data'} showBack>
      {loading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} />
        </View>
      ) : error ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : (
        <ProductForm
          initialValues={item || {}}
          initialImageUrl={item?.imageUrl}
          submitLabel="Simpan Perubahan"
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      )}
    </AdminShell>
  );
}
