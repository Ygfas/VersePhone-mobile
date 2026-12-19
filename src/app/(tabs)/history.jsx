import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Pressable,
  AppState} from 'react-native';
import Text from '../../components/Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { TopAppBar } from '../../components/TopAppBar';
import ImageWithFallback from '../../components/ImageWithFallback';
import { useThemeMode } from '../../store/theme-store';
import { useAuth, getAuthHeaders } from '../../store/auth';
import { getApiBaseUrl } from '../../lib/api';
import {
  buildProofUploadUrl,
  fetchPaymentStatus,
  openInChrome,
  syncMyOrders,
  watchPayment,
} from '../../lib/payment';
import { useVerseAlert } from '../../hooks/useVerseAlert';
import { T, tr } from '../../store/language-store';
import LoginGate from '../../components/LoginGate';
import { paymentLabel, isCod as isCodMethod } from '../../lib/payment-labels';
import { buildInvoiceA4Html } from '../../lib/receipt-html';
import { shareOrSavePdf } from '../../lib/share-pdf';

// Tenggat bayar online (sama dengan PAYMENT_WINDOW_MS di server). COD tidak
// punya tenggat: uangnya dibayar saat barang diterima.
const PAYMENT_WINDOW_MS = 60 * 60 * 1000;

function useCountdown(deadlineMs) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadlineMs) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadlineMs]);

  if (!deadlineMs) return null;
  const remaining = deadlineMs - now;
  if (remaining <= 0) return { expired: true, text: '00:00' };
  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return { expired: false, text: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}` };
}

// --- CHIP STATUS TRANSAKSI ---
function StatusChip({ status, waitingReview }) {
  const normalized = (status || '').toLowerCase();

  let bgClass = 'bg-amber-100 dark:bg-amber-950/40';
  let textClass = 'text-amber-800 dark:text-amber-300';
  let iconName = 'schedule';
  let label = 'Menunggu Bayar';

  if (normalized === 'success') {
    bgClass = 'bg-emerald-100 dark:bg-emerald-950/40';
    textClass = 'text-emerald-800 dark:text-emerald-300';
    iconName = 'verified';
    label = 'Dibayar';
  } else if (normalized === 'process') {
    bgClass = 'bg-sky-100 dark:bg-sky-950/40';
    textClass = 'text-sky-800 dark:text-sky-300';
    iconName = 'inventory-2';
    label = 'Diproses';
  } else if (normalized === 'shipped') {
    bgClass = 'bg-indigo-100 dark:bg-indigo-950/40';
    textClass = 'text-indigo-800 dark:text-indigo-300';
    iconName = 'local-shipping';
    label = 'Sedang Dikirim';
  } else if (normalized === 'delivered') {
    bgClass = 'bg-emerald-100 dark:bg-emerald-950/40';
    textClass = 'text-emerald-800 dark:text-emerald-300';
    iconName = 'check-circle';
    label = 'Selesai / Diterima';
  } else if (normalized === 'cancelled') {
    bgClass = 'bg-rose-100 dark:bg-rose-950/40';
    textClass = 'text-rose-800 dark:text-rose-300';
    iconName = 'cancel';
    label = 'Dibatalkan';
  }

  // Bukti pembayaran sudah dikirim tapi belum diputuskan admin
  if (waitingReview) {
    bgClass = 'bg-violet-100 dark:bg-violet-950/40';
    textClass = 'text-violet-800 dark:text-violet-300';
    iconName = 'hourglass-top';
    label = 'Menunggu Review';
  }

  return (
    <View className={`flex-row items-center rounded-full px-2.5 py-1 ${bgClass}`}>
      <MaterialIcons name={iconName} size={14} className={textClass} />
      <Text className={`ml-1 text-[11px] font-bold ${textClass}`}>
        <T>{label}</T>
      </Text>
    </View>
  );
}

// --- TIMELINE STATUS PESANAN ---
const TIMELINE_STEPS = ['Dibuat', 'Diproses', 'Dikirim', 'Selesai'];

function timelineIndex(status) {
  switch (status) {
    case 'Pending':
      return 0;
    case 'Process':
      return 1;
    case 'Shipped':
    case 'Delivered':
      return 2;
    case 'Success':
      return 3;
    default:
      return -1; // Cancelled / status lain tidak punya timeline
  }
}

function OrderTimeline({ status, isDark }) {
  const index = timelineIndex(status);
  if (index < 0) return null;
  const line = (done) => (done ? '#2196F3' : isDark ? '#334155' : '#DCE7F5');
  return (
    <View>
      <View className="flex-row items-center px-1">
        {TIMELINE_STEPS.map((step, i) => (
          <React.Fragment key={step}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: i <= index ? '#2196F3' : line(false),
              }}
            >
              {i < index ? <MaterialIcons name="check" size={9} color="#FFFFFF" /> : null}
            </View>
            {i < TIMELINE_STEPS.length - 1 ? (
              <View style={{ flex: 1, height: 2, backgroundColor: line(i < index) }} />
            ) : null}
          </React.Fragment>
        ))}
      </View>
      <View className="flex-row justify-between mt-1">
        {TIMELINE_STEPS.map((step, i) => (
          <Text
            key={step}
            style={{
              fontSize: 9,
              fontWeight: i <= index ? '700' : '400',
              color: i <= index ? (isDark ? '#90CAF9' : '#1976D2') : isDark ? '#64748B' : '#94A3B8',
            }}
          >
            {step}
          </Text>
        ))}
      </View>
    </View>
  );
}

// --- BARIS DETAIL PESANAN ---
function DetailRow({ label, value, mono }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-xs text-outline dark:text-[#90CAF9]">{label}</Text>
      <Text
        className={`text-xs font-bold text-onSurface dark:text-[#E3F2FD] text-right flex-1 ${
          mono ? 'font-mono' : ''
        }`}
        numberOfLines={1}
      >
        {value || '-'}
      </Text>
    </View>
  );
}

// --- KARTU RIWAYAT PESANAN ---
function OrderCard({ order, onOpen, onConfirmDelivered, onCheckPayment, isUpdating }) {
  const router = useRouter();
  const isDark = useThemeMode();
  const baseUrl = getApiBaseUrl();
  const [copied, setCopied] = useState(false);

  const isPending = order.status === 'Pending';
  const cod = isCodMethod(order.metode);
  // COD & pesanan yang sudah dibayar tidak dihitung mundur.
  const deadlineMs = !cod && isPending && order.createdAtMs ? order.createdAtMs + PAYMENT_WINDOW_MS : null;
  const countdown = useCountdown(deadlineMs);
  const isShippedOrProcess = order.status === 'Shipped' || order.status === 'Process' || order.status === 'Success';
  const isDelivered = order.status === 'Delivered';

  const imageUrl = order.image
    ? `${baseUrl}${order.image}`
    : 'https://via.placeholder.com/150';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onOpen(order)}
      className="bg-white dark:bg-[#1E293B] rounded-[20px] p-4 shadow-sm border border-outlineVariant/50 dark:border-[#334155] gap-3"
    >
      {/* Header: No. Transaksi + Status Badge */}
      <View className="flex-row items-center justify-between pb-2 border-b border-outlineVariant/40 dark:border-[#334155]">
        <View className="flex-1 pr-2">
          <Text className="text-[11px] font-semibold text-outline dark:text-[#90CAF9] uppercase">
            <T>Kode Pesanan</T>
          </Text>
          <Text className="text-xs font-mono font-bold text-onSurface dark:text-[#E3F2FD] mt-0.5">
            {order.kode_transaksi || order.id}
          </Text>
        </View>
        <StatusChip status={order.status} waitingReview={order.waitingReview} />
      </View>

      {/* Rincian Produk */}
      <View className="flex-row items-center gap-3">
        <View className="w-16 h-16 rounded-[14px] overflow-hidden bg-surfaceContainerHighest dark:bg-[#334155] border border-outlineVariant/40 dark:border-[#475569]">
          <ImageWithFallback
            uri={imageUrl}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]" numberOfLines={1}>
            {order.name}
          </Text>
          {(order.ram || order.rom) && (
            <Text className="text-xs text-outline dark:text-[#90CAF9] mt-0.5">
              {[order.ram, order.rom, order.color].filter(Boolean).join(' • ')}
            </Text>
          )}
          <Text className="text-xs text-outlineVariant dark:text-[#64748B] mt-0.5">
            {order.qty || 1} <T>barang</T>
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-xs text-outline dark:text-[#90CAF9]"><T>Total Tagihan</T></Text>
          <Text className="text-xs font-black text-primary mt-0.5">
            {order.priceFormatted}
          </Text>
        </View>
      </View>

      {/* Informasi Pengiriman Singkat */}
      {order.alamat ? (
        <View className="bg-surfaceContainerLow dark:bg-[#0F172A] p-2.5 rounded-[12px] flex-row items-start gap-1.5 border border-outlineVariant/30 dark:border-[#334155]">
          <MaterialIcons name="local-shipping" size={14} color="#2196F3" style={{ marginTop: 1 }} />
          <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] flex-1 leading-4" numberOfLines={1}>
            {order.recipient ? `${order.recipient} - ` : ''}{order.alamat}
          </Text>
        </View>
      ) : null}

      {/* Timeline status pesanan */}
      <OrderTimeline status={order.status} isDark={isDark} />

      {/* Nomor resi + salin */}
      {order.resi ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={async () => {
            await Clipboard.setStringAsync(String(order.resi));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex-row items-center gap-1.5 bg-surfaceContainerLow dark:bg-[#0F172A] px-2.5 py-2 rounded-[12px] border border-outlineVariant/30 dark:border-[#334155]"
        >
          <MaterialIcons name="inventory-2" size={13} color="#2196F3" />
          <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] flex-1" numberOfLines={1}>
            Resi: {order.resi}
          </Text>
          <MaterialIcons
            name={copied ? 'check' : 'content-copy'}
            size={13}
            color={copied ? '#22C55E' : isDark ? '#90CAF9' : '#1976D2'}
          />
          {copied ? (
            <Text className="text-[10px] font-bold text-emerald-600">Disalin</Text>
          ) : null}
        </TouchableOpacity>
      ) : null}

      {/* Metode bayar + hitung mundur (COD tanpa hitung mundur) */}
      <View className="flex-row items-center justify-between gap-2 flex-wrap">
        <View className="flex-row items-center gap-1.5 bg-primary/10 px-2.5 py-1 rounded-full">
          <MaterialIcons name={cod ? 'local-shipping' : 'payment'} size={12} color="#2196F3" />
          <Text className="text-[10px] font-bold text-primary dark:text-[#90CAF9]">
            {paymentLabel(order.metode)}
          </Text>
        </View>

        {countdown ? (
          <View
            className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full ${
              countdown.expired ? 'bg-rose-100 dark:bg-rose-950/40' : 'bg-amber-100 dark:bg-amber-950/40'
            }`}
          >
            <MaterialIcons name="timer" size={12} color={countdown.expired ? '#E11D48' : '#D97706'} />
            <Text
              className={`text-[10px] font-bold ${
                countdown.expired ? 'text-rose-700 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'
              }`}
            >
              {countdown.expired ? 'Batas bayar lewat' : (
                <>
                  Bayar dalam {countdown.text}
                </>
              )}
            </Text>
          </View>
        ) : cod && isPending ? (
          <Text className="text-[10px] font-semibold text-outline dark:text-[#90CAF9]">
            <T>Bayar tunai saat diterima</T>
          </Text>
        ) : null}
      </View>

      {/* Footer: Tanggal Pembelian + Tombol Aksi */}
      <View className="flex-row items-center justify-between pt-2 border-t border-outlineVariant/40 dark:border-[#334155]">
        <View className="flex-row items-center">
          <MaterialIcons name="schedule" size={13} color={isDark ? '#94A3B8' : '#80756C'} />
          <Text className="text-[11px] text-outline dark:text-[#94A3B8] ml-1">
            {order.date}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {/* Tombol Konfirmasi Terima Pesanan (Jika sedang dikirim/diproses) */}
          {isShippedOrProcess && (
            <TouchableOpacity
              onPress={() => onConfirmDelivered(order.kode_transaksi || order.id)}
              disabled={isUpdating}
              activeOpacity={0.8}
              className="bg-emerald-600 px-4 py-2 rounded-full flex-row items-center gap-1 shadow-sm"
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialIcons name="check" size={14} color="#FFFFFF" />
                  <Text className="text-white text-sm font-bold">
                    <T>Pesanan Diterima</T>
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Tombol Bayar / Buka Snap Midtrans (COD tidak perlu bayar online) */}
          {isPending && !cod && (
            <TouchableOpacity
              onPress={() => onCheckPayment(order.kode_transaksi || order.id)}
              disabled={isUpdating}
              activeOpacity={0.8}
              className="bg-primary px-4 py-2 rounded-full flex-row items-center gap-1 shadow-sm"
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialIcons name="payment" size={14} color="#FFFFFF" />
                  <Text className="text-white text-xs font-bold">
                    <T>Bayar Sekarang</T>
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Tombol Beli Lagi (Jika sudah Selesai/Delivered) */}
          {isDelivered && (
            <TouchableOpacity
              onPress={() => router.navigate('/(tabs)')}
              activeOpacity={0.8}
              className="border border-primary px-4 py-1.5 rounded-full flex-row items-center gap-1"
            >
              <MaterialIcons name="repeat" size={14} color="#2196F3" />
              <Text className="text-primary text-xs font-bold">
                <T>Beli Lagi</T>
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function History() {
  const router = useRouter();
  const { alert } = useVerseAlert();
  const auth = useAuth();
  const user = auth?.user;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [receiptId, setReceiptId] = useState(null);

  const [activeTab, setActiveTab] = useState('Semua');
  const tabs = ['Semua', 'Pending', 'Dikirim', 'Selesai'];

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  // Detail pesanan: hitung mundur hanya untuk pending non-COD.
  const detailCod = isCodMethod(selectedOrder?.metode);
  const detailDeadlineMs = selectedOrder && !detailCod && selectedOrder.status === 'Pending' && selectedOrder.createdAtMs
    ? selectedOrder.createdAtMs + PAYMENT_WINDOW_MS
    : null;
  const detailCountdown = useCountdown(detailDeadlineMs);

  // Ambil riwayat transaksi dari database
  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      try {
        const baseUrl = getApiBaseUrl();

        // Daftar order_id lokal (pesanan yang dibuat dari HP ini)
        let localOrderIds = [];
        try {
          const rawLocal = await AsyncStorage.getItem('verse_local_orders');
          if (rawLocal) localOrderIds = JSON.parse(rawLocal);
        } catch (e) {
          console.warn('Read local orders error:', e);
        }

        const userId = user?.id_user || user?.id || null;

        // Tanpa login: riwayat dikosongkan, pengguna harus login dulu
        if (!userId) {
          setOrders([]);
          setLoading(false);
          setRefreshing(false);
          return;
        }

        const params = new URLSearchParams();
        if (userId) params.append('id_user', String(userId));
        if (user?.username) params.append('username', String(user.username));
        if (user?.email) params.append('email', String(user.email));

        const url = `${baseUrl}/api/transaksi?${params.toString()}`;
        const readOrders = async () => {
          const response = await fetch(`${url}&_t=${Date.now()}`, {
            headers: getAuthHeaders({ 'Cache-Control': 'no-cache', Pragma: 'no-cache' }),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          return Array.isArray(data) ? data : [];
        };

        if (!silent) console.log('[History] Fetching transaction history from:', url);

        const data = await readOrders();
        setOrders(data);

        // Rekonsiliasi dengan Midtrans di latar belakang. Inilah yang memulihkan
        // pesanan yang sebenarnya sudah dibayar tapi masih Pending/Cancelled.
        const needsSync = data.some(
          (order) => order.status === 'Pending' || order.status === 'Cancelled'
        );

        if (needsSync) {
          try {
            await syncMyOrders({
              idUser: userId,
              orderIds: userId ? [] : localOrderIds,
            });
            setOrders(await readOrders());
          } catch (syncError) {
            console.warn('[History] Sinkronisasi Midtrans gagal:', syncError.message);
          }
        }
      } catch (error) {
        console.warn('[History] Error fetching orders:', error.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  // Muat ulang setiap tab Riwayat dibuka
  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  // Muat ulang saat aplikasi kembali aktif (mis. setelah unggah bukti di Chrome)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchOrders({ silent: true });
    });
    return () => subscription.remove();
  }, [fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  // Konfirmasi Terima Pesanan oleh User
  const handleConfirmDelivered = (orderId) => {
    alert(
      'Konfirmasi Penerimaan',
      'Apakah Anda yakin barang pesanan ini sudah sampai dan telah Anda terima dengan baik?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Sudah Diterima',
          onPress: async () => {
            setUpdatingId(orderId);
            try {
              const res = await fetch(`${getApiBaseUrl()}/api/transaksi`, {
                method: 'PATCH',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                  order_id: orderId,
                  status: 'Delivered',
                }),
              });

              const result = await res.json();
              if (res.ok && result.success) {
                alert('Sukses', 'Pesanan telah berhasil dikonfirmasi selesai!');
                fetchOrders();
              } else {
                alert('Gagal', result.error || 'Gagal mengonfirmasi pesanan.');
              }
            } catch (err) {
              console.error('Confirm Delivered Error:', err);
              alert('Error', 'Gagal terhubung ke server.');
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  };

  // Buka halaman bayar ulang di Chrome, lalu pantau statusnya
  const handleCheckPayment = async (orderId) => {
    setUpdatingId(orderId);
    try {
      const baseUrl = getApiBaseUrl();

      // 1. Server selalu bertanya ke Midtrans lebih dulu
      const status = await fetchPaymentStatus(orderId);
      console.log('[History] Check payment status:', status);

      if (['Process', 'Success', 'Shipped', 'Delivered'].includes(status.status)) {
        alert(tr('Status Pembayaran'), `${tr('Pembayaran berhasil. Pesanan berstatus')} ${status.status}.`);
        fetchOrders();
        return;
      }

      if (status.waiting_review) {
        alert(
          'Menunggu Review Admin',
          'Bukti pembayaran sudah diterima. Admin akan memverifikasi pesanan Anda.'
        );
        return;
      }

      // 2. Minta halaman pembayaran (dipakai ulang bila masih berlaku)
      const snapRes = await fetch(
        `${baseUrl}/api/payment/redirect?order_id=${encodeURIComponent(orderId)}&_t=${Date.now()}`
      );
      const snapData = await snapRes.json();

      if (snapData.already_paid || snapData.paid) {
        alert('Status Pembayaran', 'Pembayaran berhasil. Pesanan sedang diproses.');
        fetchOrders();
        return;
      }

      if (!snapData.redirectUrl) {
        alert(
          'Pembayaran Tidak Bisa Dilanjutkan',
          snapData.error ||
            'Batas 60 menit sudah lewat. Silakan kirim bukti pembayaran untuk direview admin.'
        );
        return;
      }

      // 3. Buka di Chrome (bukan webview), lalu tunggu status final
      const trackId = snapData.order_id || orderId;
      await openInChrome(snapData.redirectUrl);

      const finalStatus = await watchPayment(trackId, { maxPolls: 20, intervalMs: 4000 });
      const statusName = finalStatus?.status || 'Pending';

      if (['Process', 'Success', 'Shipped', 'Delivered'].includes(statusName)) {
        alert(tr('Pembayaran Berhasil'), `${tr('Status pesanan:')} ${statusName}.`);
      } else if (statusName === 'Cancelled') {
        alert(
          'Pembayaran Tidak Terdeteksi',
          'Anda masih bisa mengirim bukti pembayaran dari kartu pesanan ini untuk direview admin.'
        );
      } else {
        alert(
          'Menunggu Pembayaran',
          'Pembayaran belum terdeteksi. Sisa waktu 60 menit sejak pesanan dibuat.'
        );
      }
      fetchOrders();
    } catch (err) {
      console.warn('Check Payment Error:', err);
      alert('Gagal Memeriksa Status', err.message || 'Tidak bisa menghubungi server.');
    } finally {
      setUpdatingId(null);
    }
  };

  // Buka detail pesanan (seluruh kartu bisa ditekan)
  const openOrderDetail = (order) => {
    setSelectedOrder(order);
    setShowDetail(true);
  };

  // Kirim bukti pembayaran lewat form di Chrome
  // Bukti pesanan (invoice PDF) — hanya untuk pesanan yang sudah selesai,
  // dipakai pembeli sebagai bukti pembelian/garansi.
  const handleDownloadReceipt = async (order) => {
    if (!order) return;
    setReceiptId(order.kode_transaksi || order.id);
    try {
      const html = buildInvoiceA4Html({
        invoice: {
          kode_transaksi: order.kode_transaksi || order.id,
          status: order.status,
          produk: {
            nama: order.name,
            RAM: order.ram ? String(order.ram).replace(/\s*GB$/i, '') : null,
            ROM: order.rom,
            warna: order.color,
            hargaIdr: order.price,
            diskon: order.discount || 0,
          },
          resi: order.resi || null,
          pelanggan: {
            nama: order.recipient || user?.username || 'Pelanggan',
            kontak: order.phone || '-',
            alamat: order.alamat || '-',
          },
          pembayaran: { waktu_pembayaran: order.rawDate || order.date },
        },
        settings: null,
      });
      // PDF Android ditulis lewat Storage Access Framework (tanpa expo-sharing).
      const status = await shareOrSavePdf(html, {
        dialogTitle: `Bukti ${order.kode_transaksi || order.id}`,
        fileName: `Bukti-${order.kode_transaksi || order.id}`,
      });
      if (status === 'download') {
        alert('Bukti tersimpan', 'File PDF bukti pesanan sudah disimpan ke folder Download.');
      }
    } catch (error) {
      alert('Gagal membuat bukti', error.message || 'Coba lagi.');
    } finally {
      setReceiptId(null);
    }
  };

  const handleUploadProof = async (order) => {
    if (!order) return;
    const orderId = order.kode_transaksi || order.id;
    try {
      await openInChrome(buildProofUploadUrl(orderId, user?.id_user || user?.id));
      setShowDetail(false);
      alert(
        'Unggah Bukti Pembayaran',
        'Kirim gambar bukti transfer di halaman Chrome. Setelah selesai, kembali ke aplikasi untuk memperbarui status.'
      );
    } catch (error) {
      alert('Gagal Membuka Browser', error.message || 'Chrome tidak bisa dibuka.');
    }
  };

  // Cek ulang status tanpa membuka halaman pembayaran
  const handleRefreshStatus = async (order) => {
    if (!order) return;
    const orderId = order.kode_transaksi || order.id;
    setUpdatingId(orderId);
    try {
      const status = await fetchPaymentStatus(orderId);
      setShowDetail(false);
      alert(
        'Status Pembayaran',
        `Status saat ini: ${status.status}${
          status.waiting_review ? '\nBukti pembayaran menunggu review admin.' : ''
        }`
      );
      fetchOrders();
    } catch (error) {
      alert('Gagal Cek Status', error.message || 'Tidak bisa menghubungi server.');
    } finally {
      setUpdatingId(null);
    }
  };

  // Filter daftar berdasarkan Tab Aktif
  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'Semua') return true;
    if (activeTab === 'Pending') return o.status === 'Pending';
    if (activeTab === 'Dikirim') return o.status === 'Shipped' || o.status === 'Process';
    if (activeTab === 'Selesai') return o.status === 'Delivered' || o.status === 'Success';
    return true;
  });

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Riwayat Pesanan" />

      {!user ? (
        <LoginGate message="Login terlebih dahulu untuk melihat riwayat pesanan." />
      ) : (
        <>
      {/* Tab Filter Pesanan */}
      <View className="flex-row h-[48px] border-b border-outlineVariant dark:border-[#334155] bg-white dark:bg-[#1E293B]">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
              className="flex-1 items-center justify-center relative"
            >
              <Text
                className={`text-xs font-bold ${
                  isSelected ? 'text-primary' : 'text-outline dark:text-[#90CAF9]'
                }`}
              >
                <T>{tab}</T>
              </Text>
              {isSelected && (
                <View className="absolute bottom-0 w-12 h-[3px] bg-primary rounded-t-full" />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Konten Daftar Riwayat */}
      {loading ? (
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color="#2196F3" />
          <Text className="text-xs text-outline dark:text-[#90CAF9] mt-3 font-medium">
            <T>Memuat riwayat transaksi...</T>
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2196F3']} />
          }
        >
          {filteredOrders.length === 0 ? (
            <View className="items-center py-24 px-6">
              <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center mb-3">
                <MaterialIcons name="receipt-long" size={36} color="#2196F3" />
              </View>
              <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] text-center">
                <T>Belum Ada Pesanan</T>
              </Text>
              <Text className="text-xs text-outline dark:text-[#90CAF9] text-center mt-1 leading-5">
                {activeTab === 'Semua'
                  ? 'Anda belum memiliki transaksi pesanan. Mulai belanja produk favorit Anda sekarang!'
                  : `Tidak ada pesanan dengan status "${activeTab}".`}
              </Text>
              <TouchableOpacity
                onPress={() => router.navigate('/(tabs)')}
                activeOpacity={0.85}
                className="bg-primary px-6 py-2.5 rounded-full mt-5"
              >
                <Text className="text-white font-bold text-xs">
                  <T>Mulai Belanja</T>
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredOrders.map((order) => (
              <OrderCard
                key={order.kode_transaksi || order.id_transaksi || order.id}
                order={order}
                onOpen={openOrderDetail}
                onConfirmDelivered={handleConfirmDelivered}
                onCheckPayment={handleCheckPayment}
                isUpdating={updatingId === (order.kode_transaksi || order.id)}
              />
            ))
          )}
        </ScrollView>
      )}
        </>
      )}

      {/* MODAL DETAIL + AKSI PESANAN */}
      <Modal
        visible={showDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDetail(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowDetail(false)}>
          <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD]">Detail Pesanan</Text>
              <TouchableOpacity onPress={() => setShowDetail(false)}>
                <MaterialIcons name="close" size={22} color="#90CAF9" />
              </TouchableOpacity>
            </View>

            {selectedOrder ? (
              <>
                <View className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[16px] p-4 gap-2">
                  <DetailRow
                    label="Kode Pesanan"
                    value={selectedOrder.kode_transaksi || selectedOrder.id}
                    mono
                  />
                  <DetailRow label="Status" value={selectedOrder.status} />
                  <DetailRow label="Pembayaran" value={paymentLabel(selectedOrder.metode)} />
                  {detailCountdown ? (
                    <DetailRow
                      label="Batas Bayar"
                      value={detailCountdown.expired ? 'Lewat' : detailCountdown.text}
                    />
                  ) : null}
                  <DetailRow label="Total" value={selectedOrder.priceFormatted} />
                  <DetailRow label="Tanggal" value={selectedOrder.date} />
                  <DetailRow label="Produk" value={selectedOrder.name} />
                  {selectedOrder.resi ? (
                    <DetailRow label="Nomor Resi" value={selectedOrder.resi} mono />
                  ) : null}
                  {selectedOrder.voucher ? (
                    <DetailRow
                      label="Voucher"
                      value={`${selectedOrder.voucher} (-Rp ${(selectedOrder.discount || 0).toLocaleString('id-ID')})`}
                    />
                  ) : null}
                </View>

                {detailCod && ['Pending', 'Process', 'Shipped'].includes(selectedOrder.status) ? (
                  <View className="flex-row items-start gap-2 bg-sky-50 dark:bg-sky-950/40 rounded-[14px] p-3">
                    <MaterialIcons name="local-shipping" size={16} color="#0284C7" />
                    <Text className="text-[11px] text-sky-700 dark:text-sky-300 flex-1 leading-4">
                      Bayar tunai saat pesanan diterima. Status menunggu konfirmasi admin — tidak ada
                      batas waktu pembayaran untuk COD.
                    </Text>
                  </View>
                ) : null}

                {selectedOrder.waitingReview && !detailCod ? (
                  <View className="flex-row items-start gap-2 bg-violet-50 dark:bg-violet-950/40 rounded-[14px] p-3">
                    <MaterialIcons name="hourglass-top" size={16} color="#7C3AED" />
                    <Text className="text-[11px] text-violet-700 dark:text-violet-300 flex-1 leading-4">
                      Bukti pembayaran sudah terkirim dan sedang menunggu review admin. Status
                      berubah menjadi Diproses setelah disetujui.
                    </Text>
                  </View>
                ) : null}

                {['Pending', 'Cancelled'].includes(selectedOrder.status) && !selectedOrder.waitingReview && !detailCod ? (
                  <View className="flex-row items-start gap-2 bg-amber-50 dark:bg-amber-950/40 rounded-[14px] p-3">
                    <MaterialIcons name="info-outline" size={16} color="#D97706" />
                    <Text className="text-[11px] text-amber-700 dark:text-amber-300 flex-1 leading-4">
                      Sudah transfer tapi status belum berubah? Kirim gambar bukti pembayaran agar
                      admin dapat memverifikasi dan mengubah status menjadi Diproses.
                    </Text>
                  </View>
                ) : null}

                {!detailCod && !['Process', 'Shipped', 'Delivered', 'Success'].includes(selectedOrder.status) ? (
                  <TouchableOpacity
                    onPress={() => handleUploadProof(selectedOrder)}
                    activeOpacity={0.85}
                    className="bg-primary w-full py-3.5 rounded-[16px] items-center justify-center flex-row gap-2"
                  >
                    <MaterialIcons name="receipt-long" size={16} color="#FFFFFF" />
                    <Text className="text-white font-bold text-sm">Kirim Bukti Pembayaran</Text>
                  </TouchableOpacity>
                ) : null}

                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => handleRefreshStatus(selectedOrder)}
                    disabled={updatingId === (selectedOrder.kode_transaksi || selectedOrder.id)}
                    activeOpacity={0.85}
                    className="flex-1 py-3 rounded-[16px] items-center border border-outlineVariant dark:border-[#334155] flex-row justify-center gap-1.5"
                  >
                    {updatingId === (selectedOrder.kode_transaksi || selectedOrder.id) ? (
                      <ActivityIndicator size="small" color="#2196F3" />
                    ) : (
                      <MaterialIcons name="sync" size={16} color="#2196F3" />
                    )}
                    <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-xs">Cek Status</Text>
                  </TouchableOpacity>

                  {['Process', 'Shipped'].includes(selectedOrder.status) ? (
                    <TouchableOpacity
                      onPress={() => {
                        setShowDetail(false);
                        handleConfirmDelivered(selectedOrder.kode_transaksi || selectedOrder.id);
                      }}
                      activeOpacity={0.85}
                      className="flex-1 py-3 rounded-[16px] items-center bg-emerald-600 flex-row justify-center gap-1.5"
                    >
                      <MaterialIcons name="check" size={16} color="#FFFFFF" />
                      <Text className="text-white font-bold text-xs">Pesanan Diterima</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {['Delivered', 'Success'].includes(selectedOrder.status) || selectedOrder.resi ? (
                  <TouchableOpacity
                    onPress={() => handleDownloadReceipt(selectedOrder)}
                    disabled={receiptId === (selectedOrder.kode_transaksi || selectedOrder.id)}
                    activeOpacity={0.85}
                    className="w-full py-3 rounded-[16px] items-center bg-primary flex-row justify-center gap-1.5"
                    style={{ opacity: receiptId === (selectedOrder.kode_transaksi || selectedOrder.id) ? 0.7 : 1 }}
                  >
                    {receiptId === (selectedOrder.kode_transaksi || selectedOrder.id) ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <MaterialIcons name="download" size={16} color="#FFFFFF" />
                    )}
                    <Text className="text-white font-bold text-xs">Unduh Bukti & Resi</Text>
                  </TouchableOpacity>
                ) : null}
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
