import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../../components/admin/AdminShell';
import {
  SkeletonCardList,
  ErrorState,
  StatusBadge,
  ConfirmDialog,
} from '../../../components/admin/AdminStates';
import { useAdminTokens, getStatusTone } from '../../../theme/tokens';
import { adminFetch } from '../../../lib/admin-api';
import { formatIdr, formatDateTimeId } from '../../../lib/format';
import { buildReceiptHtml, buildInvoiceA4Html } from '../../../lib/receipt-html';
import { showAdminToast } from '../../../store/admin-toast';
import { paymentLabel, isCod } from '../../../lib/payment-labels';

export default function InvoiceDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [proofModal, setProofModal] = useState(false);
  const [statusDialog, setStatusDialog] = useState(null); // { nextStatus }
  const [reviewDialog, setReviewDialog] = useState(null); // 'approve' | 'reject'
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [inv, st] = await Promise.all([
        adminFetch(`/api/dashboard/invoice/${id}`),
        adminFetch('/api/dashboard/settings').catch(() => null),
      ]);
      setInvoice(inv);
      setSettings(st);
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

  const handleStatusChange = async (reason = '') => {
    if (!statusDialog) return;
    setBusy(true);
    try {
      await adminFetch(`/api/dashboard/invoice/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: statusDialog.nextStatus, reason }),
      });
      setStatusDialog(null);
      showAdminToast({
        type: 'success',
        title: 'Status diperbarui',
        message: `Transaksi kini berstatus ${statusDialog.nextStatus}.`,
      });
      load();
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal ubah status', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleReviewProof = async () => {
    if (!reviewDialog || !invoice) return;
    setBusy(true);
    try {
      await adminFetch('/api/dashboard/payment-review', {
        method: 'PATCH',
        body: JSON.stringify({ order_id: invoice.kode_transaksi, action: reviewDialog }),
      });
      setReviewDialog(null);
      showAdminToast({
        type: 'success',
        title: reviewDialog === 'approve' ? 'Pembayaran disetujui' : 'Pembayaran ditolak',
        message:
          reviewDialog === 'approve'
            ? 'Pesanan dipindahkan ke status Diproses.'
            : 'Pesanan dibatalkan dan stok dikembalikan.',
      });
      load();
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal memproses bukti', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await adminFetch(`/api/dashboard/invoice/${id}`, { method: 'DELETE' });
      setDeleteDialog(false);
      showAdminToast({ type: 'success', title: 'Transaksi dihapus' });
      router.replace('/(admin)/invoice');
    } catch (err) {
      setDeleteDialog(false);
      showAdminToast({ type: 'error', title: 'Tidak dapat menghapus', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handlePrintReceipt = async () => {
    if (!invoice) return;
    setPrinting(true);
    try {
      const html = buildReceiptHtml({ invoice, settings });
      await Print.printAsync({ html });
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal mencetak struk', message: err.message });
    } finally {
      setPrinting(false);
    }
  };

  const handleShareInvoicePdf = async () => {
    if (!invoice) return;
    setPrinting(true);
    try {
      const html = buildInvoiceA4Html({ invoice, settings });
      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Invoice ${invoice.kode_transaksi}`,
          UTI: '.pdf',
        });
      }
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal ekspor PDF', message: err.message });
    } finally {
      setPrinting(false);
    }
  };

  const canDelete = invoice && (invoice.status === 'Pending' || invoice.status === 'Cancelled');
  const cod = isCod(invoice?.pembayaran?.metode);
  const qty = Number(invoice?.pembayaran?.qty) || 1;
  const waitingReview =
    invoice?.pembayaran?.hasProof &&
    !['Process', 'Shipped', 'Delivered', 'Success'].includes(invoice.status);

  return (
    <AdminShell
      title="Detail Invoice"
      subtitle={invoice?.kode_transaksi || 'Memuat...'}
      showBack
    >
      {loading && !invoice ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={4} rowHeight={96} />
        </View>
      ) : error && !invoice ? (
        <View style={{ padding: spacing.lg }}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : invoice ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 48 }}>
          {/* Ringkasan */}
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[typography.caption, typography.tabular, { color: colors.textMuted }]}>
                {invoice.kode_transaksi}
              </Text>
              <StatusBadge status={invoice.status} />
            </View>
            <Text style={[typography.h1, typography.tabular, { color: colors.text }]}>
              {formatIdr(invoice.produk?.hargaIdr || 0)}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Waktu: {formatDateTimeId(invoice.pembayaran?.waktu_pembayaran)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <MaterialIcons
                name={cod ? 'local-shipping' : 'payment'}
                size={14}
                color={cod ? colors.warning : colors.textSecondary}
              />
              <Text style={[typography.caption, { color: cod ? colors.warning : colors.textSecondary, fontWeight: '600' }]}>
                {paymentLabel(invoice.pembayaran?.metode)}
              </Text>
            </View>
            {cod && invoice.status === 'Pending' ? (
              <Text style={[typography.caption, { color: colors.warning }]}>
                COD belum dibayar. Konfirmasi ke Diproses saat barang disiapkan/diantar — tidak ada batas
                waktu bayar, uang diterima kurir.
              </Text>
            ) : null}
          </View>

          {/* Review Bukti Pembayaran jika ada */}
          {invoice.pembayaran?.buktiDataUri ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: waitingReview ? colors.warning : colors.border,
                borderRadius: radius.md,
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              <Text style={[typography.h2, { color: colors.text }]}>Bukti Pembayaran</Text>
              <TouchableOpacity onPress={() => setProofModal(true)} accessibilityRole="button">
                <Image
                  source={{ uri: invoice.pembayaran.buktiDataUri }}
                  style={{ width: '100%', height: 180, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
                  contentFit="contain"
                />
                <Text style={[typography.caption, { color: colors.accentText, textAlign: 'center', marginTop: 4 }]}>
                  Ketuk gambar untuk memperbesar
                </Text>
              </TouchableOpacity>

              {waitingReview ? (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <TouchableOpacity
                    onPress={() => setReviewDialog('reject')}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: radius.sm,
                      backgroundColor: colors.dangerSoft,
                      borderWidth: 1,
                      borderColor: colors.danger,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[typography.body, { color: colors.danger, fontWeight: '700' }]}>
                      Tolak Bukti
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setReviewDialog('approve')}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: radius.sm,
                      backgroundColor: colors.success,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[typography.body, { color: '#FFFFFF', fontWeight: '700' }]}>
                      Setujui (Proses)
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Produk */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              gap: spacing.xs,
            }}
          >
            <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
              Item Pesanan
            </Text>
            <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
              {invoice.produk?.nama || '-'}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {[invoice.produk?.RAM ? `${invoice.produk.RAM} GB` : null, invoice.produk?.ROM, invoice.produk?.warna]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <Text style={[typography.body, typography.tabular, { color: colors.accentText, fontWeight: '700', marginTop: 4 }]}>
              {qty} x {formatIdr(invoice.produk?.hargaIdr || 0)}
            </Text>
          </View>

          {/* Pelanggan */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.lg,
              gap: spacing.xs,
            }}
          >
            <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
              Pelanggan & Pengiriman
            </Text>
            <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
              {invoice.pelanggan?.nama}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Kontak: {invoice.pelanggan?.kontak}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {invoice.pelanggan?.alamat}
            </Text>
          </View>

          {/* Cetak & Bagikan */}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TouchableOpacity
              onPress={handlePrintReceipt}
              disabled={printing}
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
              {printing ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <>
                  <MaterialIcons name="print" size={18} color={colors.onAccent} />
                  <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
                    Cetak Struk
                  </Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShareInvoicePdf}
              disabled={printing}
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
              <MaterialIcons name="picture-as-pdf" size={18} color={colors.text} />
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                Bagikan PDF
              </Text>
            </TouchableOpacity>
          </View>

          {/* Ubah Status */}
          {invoice.allowedTransitions?.length > 0 ? (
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
              <Text style={[typography.h2, { color: colors.text }]}>Ubah Status Pesanan</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {invoice.allowedTransitions.map((next) => {
                  const tone = getStatusTone(next, colors);
                  return (
                    <TouchableOpacity
                      key={next}
                      onPress={() => setStatusDialog({ nextStatus: next })}
                      accessibilityRole="button"
                      style={{
                        minHeight: 44,
                        paddingHorizontal: spacing.md,
                        borderRadius: radius.sm,
                        backgroundColor: tone.bg,
                        borderWidth: 1,
                        borderColor: tone.text,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={[typography.caption, { color: tone.text, fontWeight: '700' }]}>
                        Jadikan {tone.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Riwayat Status */}
          {invoice.history?.length > 0 ? (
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
              <Text style={[typography.h2, { color: colors.text }]}>Riwayat Aktivitas</Text>
              {invoice.history.map((h) => (
                <View
                  key={h.id}
                  style={{
                    borderBottomWidth: 1,
                    borderColor: colors.border,
                    paddingBottom: spacing.sm,
                  }}
                >
                  <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
                    {h.detail || h.action}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                    {h.actor_name} · {formatDateTimeId(h.created_at)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {canDelete ? (
            <TouchableOpacity
              onPress={() => setDeleteDialog(true)}
              accessibilityRole="button"
              style={{
                minHeight: 44,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.danger,
                backgroundColor: colors.dangerSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.body, { color: colors.danger, fontWeight: '700' }]}>
                Hapus Transaksi
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      ) : null}

      {/* Modal Zoom Bukti */}
      <Modal visible={proofModal} transparent animationType="fade" onRequestClose={() => setProofModal(false)}>
        <Pressable
          onPress={() => setProofModal(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.9)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          {invoice?.pembayaran?.buktiDataUri ? (
            <Image
              source={{ uri: invoice.pembayaran.buktiDataUri }}
              style={{ width: '100%', height: '80%' }}
              contentFit="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={Boolean(statusDialog)}
        title={`Ubah status ke ${statusDialog?.nextStatus}?`}
        message={
          statusDialog?.nextStatus === 'Cancelled'
            ? `Pembatalan akan mengembalikan ${qty} unit stok ke produk terkait.`
            : cod && statusDialog?.nextStatus === 'Process'
            ? 'Pesanan COD masuk proses. Pastikan barang disiapkan/diantar — uang ditagih tunai saat diterima.'
            : 'Perubahan status akan dicatat ke log aktivitas.'
        }
        confirmLabel="Simpan Status"
        destructive={statusDialog?.nextStatus === 'Cancelled'}
        requireReason={statusDialog?.nextStatus === 'Cancelled'}
        reasonPlaceholder="Alasan pembatalan wajib diisi..."
        loading={busy}
        onConfirm={handleStatusChange}
        onCancel={() => setStatusDialog(null)}
      />

      <ConfirmDialog
        visible={Boolean(reviewDialog)}
        title={reviewDialog === 'approve' ? 'Setujui Bukti Pembayaran?' : 'Tolak Bukti Pembayaran?'}
        message={
          reviewDialog === 'approve'
            ? 'Status pesanan akan diubah menjadi Diproses.'
            : 'Pesanan akan dibatalkan dan stok produk dikembalikan.'
        }
        confirmLabel={reviewDialog === 'approve' ? 'Setujui' : 'Tolak'}
        destructive={reviewDialog === 'reject'}
        loading={busy}
        onConfirm={handleReviewProof}
        onCancel={() => setReviewDialog(null)}
      />

      <ConfirmDialog
        visible={deleteDialog}
        title="Hapus Transaksi?"
        message="Data transaksi yang dihapus tidak dapat dipulihkan."
        confirmLabel="Hapus"
        destructive
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog(false)}
      />
    </AdminShell>
  );
}
