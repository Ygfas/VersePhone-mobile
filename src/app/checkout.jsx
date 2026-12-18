import React, { useState, useEffect } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Modal, Pressable, ActivityIndicator } from 'react-native';
import Text from '../components/Text.jsx';
import TextInput from '../components/TextInput';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { useCart, removeFromCart } from '../store/cart';
import { useThemeMode } from '../store/theme-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddresses } from '../store/address';
import { useAuth } from '../store/auth';
import { TopAppBar } from '../components/TopAppBar';
import GlassCard from '../components/GlassCard';
import { PAYMENT_LIMIT_IDR, isLimitedMethod } from '../lib/payment-labels';
import { PAYMENT_METHODS } from '../lib/payment-methods';
import { getApiBaseUrl } from '../lib/api';
import { buildProofUploadUrl, fetchPaymentStatus, openInChrome, watchPayment } from '../lib/payment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useVerseAlert } from '../hooks/useVerseAlert';
import { tr } from '../store/language-store';
import LoginGate from '../components/LoginGate';

export default function CheckoutScreen() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { alert } = useVerseAlert();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const cart = useCart() || [];
  const addresses = useAddresses();
  const auth = useAuth();
  const user = auth?.user;
  const [isProcessing, setIsProcessing] = useState(false);

  // Determine items based on purchase method (buyDirect vs Cart)
  const isBuyDirect = params.buyDirect === '1';
  const directItem = isBuyDirect ? {
    id: params.id || 'direct-item',
    name: params.name || 'Product',
    brand: params.brand || 'Brand',
    price: Number(params.price) || 0,
    image: params.image || '',
    color: params.color || 'Default',
    ram: params.ram || '',
    rom: params.rom || '',
    qty: Number(params.qty) || 1,
  } : null;

  const checkoutItems = isBuyDirect ? (directItem ? [directItem] : []) : (Array.isArray(cart) ? cart.filter(i => i && i.checked) : []);

  // Qty per baris bisa diubah di layar ini (bukan angka mati). Disimpan per
  // kunci baris supaya item keranjang & beli-langsung sama-sama jalan.
  const [qtyOverrides, setQtyOverrides] = useState({});
  const qtyKeyOf = (item, index) => item.cartKey || item.id || `baris-${index}`;
  const clampQty = (value) => Math.min(99, Math.max(1, Number(value) || 1));
  const lineItems = (Array.isArray(checkoutItems) ? checkoutItems : []).map((item, index) => {
    const key = qtyKeyOf(item, index);
    return { ...item, qty: clampQty(qtyOverrides[key] ?? item.qty) };
  });
  const changeQty = (key, next) => setQtyOverrides(prev => ({ ...prev, [key]: clampQty(next) }));

  // Address state - use address store
  const [selectedAddress, setSelectedAddress] = useState(null);

  // Select default address or first address on mount
  useEffect(() => {
    if (addresses.length > 0) {
      const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
      setSelectedAddress(prev => prev?.id === defaultAddr.id ? prev : defaultAddr);
    }
  }, [addresses]);

  const [showAddressModal, setShowAddressModal] = useState(false);

  // Courier state
  const couriers = [
    { id: 'reg', name: 'Reguler (JNE / J&T)', price: 20000, estimate: 'Estimasi tiba 2-3 hari' },
    { id: 'instant', name: 'Instant (Gojek / Grab)', price: 35000, estimate: 'Tiba dalam 3 jam' },
    { id: 'cargo', name: 'Kargo (SiCepat Cargo)', price: 50000, estimate: 'Estimasi tiba 4-6 hari' },
  ];
  const [selectedCourier, setSelectedCourier] = useState(couriers[0]);
  const [showCourierModal, setShowCourierModal] = useState(false);

  // Payment method state — daftar sama dengan halaman /payment
  const paymentMethods = PAYMENT_METHODS;
  const [selectedPayment, setSelectedPayment] = useState(paymentMethods[0]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Voucher state
  const [voucherCode, setVoucherCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [voucherApplied, setVoucherApplied] = useState(false);
  const [voucherChecking, setVoucherChecking] = useState(false);

  // Success modal state
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState(null);
  const [lastOrderId, setLastOrderId] = useState(null);
  const [pendingStatus, setPendingStatus] = useState('Pending');
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [liveStatus, setLiveStatus] = useState(null);

  // Setelah lunas, kembali ke beranda otomatis (tanpa perlu klik apa pun).
  useEffect(() => {
    if (!showSuccessModal) return undefined;
    const timer = setTimeout(() => {
      setShowSuccessModal(false);
      router.replace('/(tabs)');
    }, 2200);
    return () => clearTimeout(timer);
  }, [showSuccessModal, router]);

  const handleApplyVoucher = async () => {
    const kode = voucherCode.trim().toUpperCase();
    if (!kode) {
      alert('Kode voucher kosong', 'Masukkan kode voucher terlebih dahulu.');
      return;
    }
    setVoucherChecking(true);
    try {
      const userId = user?.id_user || user?.id || '';
      const res = await fetch(
        `${getApiBaseUrl()}/api/voucher?kode=${encodeURIComponent(kode)}&subtotal=${Math.round(productsSubtotal)}&ongkir=${Math.round(shippingCost || 0)}&id_user=${userId}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.valid) {
        setDiscount(0);
        setVoucherApplied(false);
        alert('Voucher tidak valid', data.error || 'Kode voucher tidak bisa dipakai.');
        return;
      }
      setDiscount(data.diskon);
      setVoucherApplied(true);
      setVoucherCode(data.kode);
    } catch (error) {
      alert('Gagal memeriksa voucher', error.message || 'Tidak bisa menghubungi server.');
    } finally {
      setVoucherChecking(false);
    }
  };

  // Calculations
  const priceOf = (item) => (typeof item.price === 'number'
    ? item.price
    : parseFloat(String(item.price || 0).replace(/[^0-9.]/g, '')) || 0);
  const productsSubtotal = lineItems.reduce((acc, item) => acc + priceOf(item) * item.qty, 0);
  const shippingCost = selectedCourier.price;
  const adminFee = 1000;
  const totalPayment = Math.max(0, productsSubtotal + shippingCost + adminFee - discount);
  const overPaymentLimit = isLimitedMethod(selectedPayment.id) && totalPayment > PAYMENT_LIMIT_IDR;

  const handlePayOrder = () => {
    if (checkoutItems.length === 0) {
      alert('Checkout Kosong', 'Tidak ada produk yang dipilih untuk di-checkout.');
      return;
    }
    if (!selectedAddress) {
      alert('Alamat Diperlukan', 'Silakan pilih atau tambah alamat pengiriman terlebih dahulu sebelum checkout.', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Tambah Alamat', onPress: () => router.push('/alamat-pengiriman') },
      ]);
      return;
    }
    if (overPaymentLimit) {
      alert(
        'Metode Pembayaran Dibatasi',
        `${tr('COD dan e-wallet maksimal Rp')} ${PAYMENT_LIMIT_IDR.toLocaleString('id-ID')}. ${tr('Total tagihan Rp')} ${totalPayment.toLocaleString('id-ID')} — ${tr('pilih transfer bank atau kartu.')}`
      );
      return;
    }

    setShowConfirmModal(true);
  };

  // Buka form unggah bukti pembayaran di Chrome
  const handleOpenProofUpload = async () => {
    const orderId = lastOrderId || pendingOrderId;
    if (!orderId) return;
    try {
      await openInChrome(buildProofUploadUrl(orderId, user?.id_user || user?.id));
      setShowPendingModal(false);
      alert(
        'Unggah Bukti Pembayaran',
        'Kirim gambar bukti transfer di halaman Chrome yang terbuka. Setelah itu kembali ke aplikasi dan buka Riwayat Pesanan.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      alert('Gagal Membuka Browser', error.message || 'Chrome tidak bisa dibuka.');
    }
  };

  // Cek ulang status pembayaran tanpa menunggu pemantauan selesai
  const handleCheckAgain = async () => {
    const orderId = lastOrderId || pendingOrderId;
    if (!orderId) return;
    setIsProcessing(true);
    try {
      const result = await fetchPaymentStatus(orderId);
      setLiveStatus(result);

      if (['Process', 'Success', 'Shipped', 'Delivered'].includes(result.status)) {
        setShowPendingModal(false);
        setShowSuccessModal(true);
      } else if (result.status === 'Cancelled') {
        setPendingStatus('Cancelled');
        alert(
          'Pesanan Dibatalkan',
          'Pembayaran tidak terdeteksi sampai batas 60 menit. Anda masih bisa mengirim bukti pembayaran untuk direview admin.'
        );
      } else if (result.waiting_review) {
        alert(
          'Menunggu Review Admin',
          'Bukti pembayaran sudah diterima dan sedang diperiksa admin.'
        );
      } else {
        alert(
          'Masih Menunggu Pembayaran',
          'Pembayaran belum terdeteksi di Midtrans. Selesaikan pembayaran atau kirim bukti transfer.'
        );
      }
    } catch (error) {
      alert('Gagal Cek Status', error.message || 'Tidak bisa menghubungi server.');
    } finally {
      setIsProcessing(false);
    }
  };

  const executeCheckout = async () => {
    setIsProcessing(true);

    try {
      const resolvedUserId = user?.id_user || user?.id || null;
      if (!resolvedUserId) {
        alert(
          'Login Diperlukan',
          'Silakan login terlebih dahulu agar transaksi terhubung ke akun Anda.',
          [{ text: 'OK' }]
        );
        setIsProcessing(false);
        return;
      }

      const payload = {
        id_produk: checkoutItems[0].id,
        first_name: selectedAddress.name,
        user_name: user?.username || selectedAddress.name || 'User',
        alamat: selectedAddress.detail,
        no_tlp_or_email: selectedAddress.phone || user?.email || '',
        payment_type: selectedPayment.id,
        price: totalPayment,
        shipping_cost: shippingCost,
        admin_fee: adminFee,
        discount: discount,
        voucher_code: voucherApplied ? voucherCode.trim().toUpperCase() : undefined,
        id_user: resolvedUserId,
        id_alamat: selectedAddress.id && !isNaN(Number(selectedAddress.id)) ? Number(selectedAddress.id) : null,
        items: lineItems.map(i => ({
          id: i.id,
          name: i.name,
          price: i.price,
          qty: i.qty,
        })),
      };

      console.log('[Checkout] Submitting payment to API:', payload);

      const response = await fetch(`${getApiBaseUrl()}/api/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data;
      try {
        const textResponse = await response.text();
        data = textResponse ? JSON.parse(textResponse) : {};
      } catch (parseErr) {
        console.error('[Checkout] Failed to parse JSON response:', parseErr);
        throw new Error('Server mengembalikan respons yang bukan JSON.');
      }

      console.log('[Checkout] API Response:', data);

      if (!response.ok || !data.success) {
        throw new Error(data.error || `${tr('Server error')} (${response.status})`);
      }

      // Simpan riwayat ID pesanan ke AsyncStorage lokal
      if (data.order_id) {
        try {
          const raw = await AsyncStorage.getItem('verse_local_orders');
          const list = raw ? JSON.parse(raw) : [];
          if (!list.includes(data.order_id)) {
            list.unshift(data.order_id);
            await AsyncStorage.setItem('verse_local_orders', JSON.stringify(list.slice(0, 50)));
          }
        } catch (storageErr) {
          console.warn('[Checkout] Failed to save local order id:', storageErr);
        }
      }

      // Bersihkan keranjang jika checkout berhasil dibuat
      if (!isBuyDirect) {
        checkoutItems.forEach(item => {
          const key = item.cartKey || item.id;
          if (key) removeFromCart(key);
        });
      }

      // COD / metode tanpa halaman Midtrans: langsung anggap selesai
      if (!data.redirectUrl) {
        setShowSuccessModal(true);
        return;
      }

      setPendingOrderId(data.order_id);
      setLastOrderId(data.order_id);

      // 1. Buka Midtrans Snap di Chrome (browser penuh, di luar aplikasi).
      //    Ini menghindari webview Expo yang sering macet saat kembali.
      console.log('[Checkout] Membuka halaman pembayaran di Chrome:', data.redirectUrl);
      try {
        await openInChrome(data.redirectUrl);
      } catch (browserErr) {
        console.warn('[Checkout] Gagal membuka halaman pembayaran:', browserErr);
      }

      // 2. Pantau status. Sinkronisasi otomatis berjalan begitu pengguna
      //    kembali dari Chrome, tanpa perlu menekan tombol apa pun.
      const finalStatus = await watchPayment(data.order_id, {
        maxPolls: 40,
        intervalMs: 4000,
        onUpdate: (status) => setLiveStatus(status),
      });

      const status = finalStatus?.status || 'Pending';
      console.log('[Checkout] Status akhir pembayaran:', status, finalStatus);

      if (['Process', 'Success', 'Shipped', 'Delivered'].includes(status)) {
        setShowSuccessModal(true);
      } else {
        // Pending (belum dibayar) atau Cancelled (lewat 60 menit / gagal).
        setPendingStatus(status === 'Cancelled' ? 'Cancelled' : 'Pending');
        setShowPendingModal(true);
      }
    } catch (e) {
      console.error('[Checkout] Pay Order Error:', e);
      alert('Gagal Memproses Pembayaran', e.message || 'Gagal terhubung ke server pembayaran Midtrans.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!user) {
    return (
      <View className="flex-1 bg-surface dark:bg-[#0F172A]">
        <TopAppBar title="Checkout Pesanan" leftIcon="arrow-back" />
        <LoginGate message="Login terlebih dahulu untuk melanjutkan checkout." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Checkout Pesanan" leftIcon="arrow-back" />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 140, gap: 16 }}>
        {/* Alamat Pengiriman (Jelas & Tidak Ambigu) */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setShowAddressModal(true)}
                  className="bg-white dark:bg-[#1E293B] p-4 rounded-[20px] border border-outlineVariant dark:border-[#334155] shadow-sm"
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2">
                      <MaterialIcons name="location-pin" size={20} color="#2196F3" />
                      <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">Alamat Pengiriman</Text>
                    </View>
                    <View className="flex-row items-center gap-1 bg-primary/10 px-3 py-1 rounded-full">
                      <Text className="text-xs font-bold text-primary">Ubah Alamat</Text>
                      <MaterialIcons name="chevron-right" size={16} color="#2196F3" />
                    </View>
                  </View>
                  {selectedAddress ? (
                    <View className="mt-1 bg-surfaceContainerLow dark:bg-[#0F172A] p-3 rounded-[14px] border border-outlineVariant/50 dark:border-[#334155]">
                      <View className="flex-row items-center gap-2 mb-1">
                        <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{selectedAddress.name}</Text>
                        <Text className="text-xs text-outline dark:text-[#90CAF9]">({selectedAddress.phone})</Text>
                        <View className="bg-primary px-2 py-0.5 rounded">
                          <Text className="text-[10px] font-bold text-white">{selectedAddress.label}</Text>
                        </View>
                      </View>
                      <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-1 leading-4" numberOfLines={2}>
                        {selectedAddress.detail}
                      </Text>
                    </View>
                  ) : (
                    <View className="mt-1 bg-surfaceContainerLow dark:bg-[#0F172A] p-4 rounded-[14px] border border-outlineVariant/50 dark:border-[#334155] items-center">
                      <MaterialIcons name="location-off" size={32} color="#80756C" />
                      <Text className="text-sm font-medium text-onSurfaceVariant dark:text-[#90CAF9] mt-2 text-center">
                        Belum ada alamat pengiriman
                      </Text>
                      <Text className="text-xs text-outline dark:text-[#90CAF9] mt-1 text-center">
                        Tambah alamat terlebih dahulu untuk melanjutkan checkout
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

        {/* Daftar Produk — neumorph x glassmorph, qty bisa diatur */}
        <GlassCard isDark={isDark} radius={20} contentStyle={{ padding: 16 }}>
          <View className="flex-row items-center justify-between mb-3">
            <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">
              Daftar Produk
            </Text>
            <Text className="text-[11px] font-semibold text-outline dark:text-[#90CAF9]">
              {lineItems.reduce((acc, i) => acc + i.qty, 0)} unit
            </Text>
          </View>
          <View className="gap-3">
            {lineItems.map((item, index) => {
              const key = qtyKeyOf(item, index);
              const unitPrice = priceOf(item);
              return (
                <View
                  key={key}
                  className="flex-row items-center gap-3 p-3 rounded-[16px] bg-white/70 dark:bg-[#0F172A]/60 border border-white/80 dark:border-[#334155]"
                >
                  <Image source={{ uri: item.image }} className="w-16 h-16 rounded-[12px] bg-surfaceContainerLow dark:bg-[#1E293B]" resizeMode="contain" />
                  <View className="flex-1 min-w-0">
                    <Text className="text-[10px] font-semibold text-outline dark:text-[#90CAF9] uppercase">{item.brand || 'Brand'}</Text>
                    <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]" numberOfLines={1}>{item.name}</Text>
                    <View className="flex-row items-center gap-1.5 mt-1">
                      {item.color ? (
                        <View className="bg-primary/10 px-1.5 py-0.5 rounded">
                          <Text className="text-[10px] text-primary dark:text-[#90CAF9]">{item.color}</Text>
                        </View>
                      ) : null}
                      {(item.ram || item.rom) ? (
                        <View className="bg-primary/10 px-1.5 py-0.5 rounded">
                          <Text className="text-[10px] text-primary dark:text-[#90CAF9]">
                            {[item.ram, item.rom].filter(Boolean).join(' / ')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text className="text-primary dark:text-[#90CAF9] font-black text-xs mt-1.5">
                      Rp {(unitPrice * item.qty).toLocaleString('id-ID')}
                    </Text>
                  </View>

                  {/* Stepper qty */}
                  <View className="items-end gap-1">
                    <View className="flex-row items-center rounded-full border border-outlineVariant dark:border-[#334155] bg-surfaceContainerLow/80 dark:bg-[#1E293B]">
                      <TouchableOpacity
                        onPress={() => changeQty(key, item.qty - 1)}
                        disabled={item.qty <= 1}
                        activeOpacity={0.7}
                        className="w-8 h-8 items-center justify-center"
                      >
                        <MaterialIcons name="remove" size={16} color={item.qty <= 1 ? '#B0BEC5' : (isDark ? '#E3F2FD' : '#0D47A1')} />
                      </TouchableOpacity>
                      <Text className="w-7 text-center text-xs font-bold text-onSurface dark:text-[#E3F2FD]">
                        {item.qty}
                      </Text>
                      <TouchableOpacity
                        onPress={() => changeQty(key, item.qty + 1)}
                        activeOpacity={0.7}
                        className="w-8 h-8 items-center justify-center"
                      >
                        <MaterialIcons name="add" size={16} color="#2196F3" />
                      </TouchableOpacity>
                    </View>
                    <Text className="text-[10px] text-outline dark:text-[#90CAF9]">
                      Rp {unitPrice.toLocaleString('id-ID')}/unit
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </GlassCard>

        {/* Opsi Pengiriman */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShowCourierModal(true)}
          className="bg-white dark:bg-[#1E293B] p-4 rounded-[20px] border border-outlineVariant dark:border-[#334155] shadow-sm flex-row items-center justify-between"
        >
          <View className="flex-1 mr-3">
            <View className="flex-row items-center gap-2 mb-1">
              <MaterialIcons name="local-shipping" size={20} color="#2196F3" />
              <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">Opsi Pengiriman</Text>
            </View>
            <Text className="text-xs font-bold text-primary mt-1">{selectedCourier.name} - Rp {selectedCourier.price.toLocaleString('id-ID')}</Text>
            <Text className="text-[11px] text-outline dark:text-[#90CAF9] mt-0.5">{selectedCourier.estimate}</Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={isDark ? '#E3F2FD' : '#64748B'} />
        </TouchableOpacity>

        {/* Voucher / Promo */}
        <View className="bg-white dark:bg-[#1E293B] p-4 rounded-[20px] border border-outlineVariant dark:border-[#334155] shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <MaterialIcons name="local-offer" size={20} color="#2196F3" />
              <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">Voucher & Promo</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/voucher')} activeOpacity={0.8} className="flex-row items-center gap-0.5">
              <Text className="text-xs font-bold text-primary dark:text-[#90CAF9]">Lihat Voucher</Text>
              <MaterialIcons name="chevron-right" size={16} color={isDark ? '#90CAF9' : '#2196F3'} />
            </TouchableOpacity>
          </View>
          <View className="flex-row gap-2 mt-2">
            <TextInput
              placeholder={tr('Masukkan kode voucher dari promo')}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              value={voucherCode}
              onChangeText={(v) => {
                setVoucherCode(v);
                if (voucherApplied) {
                  setVoucherApplied(false);
                  setDiscount(0);
                }
              }}
              autoCapitalize="characters"
              className="flex-1 bg-surfaceContainerLow dark:bg-[#0F172A] px-4 py-2.5 rounded-[12px] text-xs text-onSurface dark:text-[#E3F2FD] border border-outlineVariant dark:border-[#334155]"
            />
            <TouchableOpacity
              onPress={handleApplyVoucher}
              disabled={voucherChecking}
              activeOpacity={0.8}
              className="bg-primary px-4 py-2.5 rounded-[12px] items-center justify-center"
              style={{ opacity: voucherChecking ? 0.6 : 1 }}
            >
              <Text className="text-white font-bold text-xs">
                {voucherChecking ? 'Cek...' : 'Gunakan'}
              </Text>
            </TouchableOpacity>
          </View>
          {voucherApplied && (
            <Text className="text-xs text-emerald-600 font-bold mt-2">
              Voucher {voucherCode.toUpperCase()} dipakai — potongan Rp {discount.toLocaleString('id-ID')}.
            </Text>
          )}
        </View>

        {/* Metode Pembayaran */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShowPaymentModal(true)}
          className="bg-white dark:bg-[#1E293B] p-4 rounded-[20px] border border-outlineVariant dark:border-[#334155] shadow-sm flex-row items-center justify-between"
        >
          <View className="flex-1 mr-3">
            <View className="flex-row items-center gap-2 mb-1">
              <MaterialIcons name="payment" size={20} color="#2196F3" />
              <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">Metode Pembayaran</Text>
            </View>
            <Text className="text-xs font-bold text-primary mt-1">{selectedPayment.name}</Text>
            {isLimitedMethod(selectedPayment.id) ? (
              <Text className={`text-[11px] mt-0.5 ${overPaymentLimit ? 'text-red-500 font-bold' : 'text-outline dark:text-[#90CAF9]'}`}>
                {overPaymentLimit
                  ? `${tr('Melebihi batas Rp')} ${PAYMENT_LIMIT_IDR.toLocaleString('id-ID')} — ${tr('pilih transfer bank atau kartu.')}`
                  : `${tr('Maksimal Rp')} ${PAYMENT_LIMIT_IDR.toLocaleString('id-ID')}`}
              </Text>
            ) : null}
            {selectedPayment.id === 'all' && totalPayment > PAYMENT_LIMIT_IDR ? (
              <Text className="text-[11px] mt-0.5 text-outline dark:text-[#90CAF9]">
                E-wallet (GoPay/QRIS) dinonaktifkan untuk tagihan di atas Rp{' '}
                {PAYMENT_LIMIT_IDR.toLocaleString('id-ID')}.
              </Text>
            ) : null}
          </View>
          <MaterialIcons name="chevron-right" size={22} color={isDark ? '#E3F2FD' : '#64748B'} />
        </TouchableOpacity>

        {/* Rincian Pembayaran */}
        <View className="bg-white dark:bg-[#1E293B] p-4 rounded-[20px] border border-outlineVariant dark:border-[#334155] shadow-sm gap-2">
          <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD] mb-1">Rincian Pembayaran</Text>
          <View className="flex-row justify-between">
            <Text className="text-xs text-outline dark:text-[#90CAF9]">Subtotal Produk</Text>
            <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">Rp {productsSubtotal.toLocaleString('id-ID')}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs text-outline dark:text-[#90CAF9]">Biaya Pengiriman</Text>
            <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">Rp {shippingCost.toLocaleString('id-ID')}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs text-outline dark:text-[#90CAF9]">Biaya Layanan</Text>
            <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">Rp {adminFee.toLocaleString('id-ID')}</Text>
          </View>
          {discount > 0 && (
            <View className="flex-row justify-between">
              <Text className="text-xs text-emerald-600 font-bold">Diskon Voucher</Text>
              <Text className="text-xs font-bold text-emerald-600">-Rp {discount.toLocaleString('id-ID')}</Text>
            </View>
          )}
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] my-2" />
          <View className="flex-row justify-between items-center">
            <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">Total</Text>
            <Text className="text-sm font-black text-primary">Rp {totalPayment.toLocaleString('id-ID')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar Checkout */}
      <View
        className="absolute bottom-0 left-0 right-0 bg-white dark:bg-[#1E293B] border-t border-outlineVariant dark:border-[#334155] px-6 flex-row items-center justify-between shadow-lg"
        style={{ paddingBottom: Math.max(insets.bottom, 16), paddingTop: 16, zIndex: 50 }}
      >
        <View className="flex-1">
          <Text className="text-xs text-outline dark:text-[#90CAF9] uppercase tracking-wider font-bold">Total Tagihan</Text>
          <Text className="text-xl font-black text-primary mt-0.5">
            Rp {totalPayment.toLocaleString('id-ID')}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handlePayOrder}
          disabled={isProcessing}
          activeOpacity={0.85}
          className={`bg-primary px-8 py-3.5 rounded-[16px] shadow-md flex-row items-center gap-2 ${isProcessing ? 'opacity-70' : ''}`}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <MaterialIcons name="lock" size={16} color="#FFFFFF" />
          )}
          <Text className="text-white font-bold text-base">
            {isProcessing ? 'Memproses...' : selectedPayment.id === 'cod' ? 'Pesan Sekarang' : 'Bayar Sekarang'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* MODAL SUCCESS ORDER */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          router.replace('/(tabs)');
        }}
      >
        <View className="flex-1 bg-black/60 items-center justify-center p-6">
          <View className="bg-surface dark:bg-[#1E293B] rounded-[24px] p-6 w-full max-w-sm items-center shadow-2xl">
            <View className={`w-16 h-16 rounded-full items-center justify-center mb-4 ${selectedPayment.id === 'cod' ? 'bg-amber-100 dark:bg-amber-950/60' : 'bg-emerald-100 dark:bg-emerald-950/60'}`}>
              <MaterialIcons name={selectedPayment.id === 'cod' ? 'local-shipping' : 'check-circle'} size={36} color={selectedPayment.id === 'cod' ? '#F59E0B' : '#10B981'} />
            </View>
            <Text className="text-xl font-black text-onSurface dark:text-[#E3F2FD] text-center">
              {selectedPayment.id === 'cod' ? 'Pesanan COD Dibuat' : 'Pembayaran Berhasil!'}
            </Text>
            <Text className="text-xs text-outline dark:text-[#90CAF9] text-center mt-1">
              {selectedPayment.id === 'cod'
                ? 'Bayar tunai saat barang diterima. Status pesanan menunggu konfirmasi admin.'
                : 'Pesanan Anda telah dikonfirmasi dan sedang diproses oleh penjual.'}
            </Text>
            <View className="w-full bg-surfaceContainerLow dark:bg-[#0F172A] p-3 rounded-[16px] my-4 gap-1.5">
              <View className="flex-row justify-between">
                <Text className="text-xs text-outline">Metode Pembayaran</Text>
                <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">{selectedPayment.name}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-xs text-outline">Total Tagihan</Text>
                <Text className="text-xs font-bold text-primary">Rp {totalPayment.toLocaleString('id-ID')}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                setShowSuccessModal(false);
                router.replace('/(tabs)');
              }}
              activeOpacity={0.85}
              className="bg-primary w-full py-3.5 rounded-[16px] items-center justify-center"
            >
              <Text className="text-white font-bold text-sm">Kembali ke Beranda</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL MENUNGGU / BELUM TERVERIFIKASI */}
      <Modal
        visible={showPendingModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPendingModal(false)}
      >
        <View className="flex-1 bg-black/60 items-center justify-center p-6">
          <View className="bg-surface dark:bg-[#1E293B] rounded-[24px] p-6 w-full max-w-sm shadow-2xl">
            <View className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-950/50 items-center justify-center mb-3">
              <MaterialIcons
                name={pendingStatus === 'Cancelled' ? 'error-outline' : 'hourglass-top'}
                size={30}
                color={pendingStatus === 'Cancelled' ? '#F43F5E' : '#F59E0B'}
              />
            </View>
            <Text className="text-lg font-black text-onSurface dark:text-[#E3F2FD]">
              {pendingStatus === 'Cancelled' ? 'Pembayaran Belum Terverifikasi' : 'Menunggu Pembayaran'}
            </Text>
            <Text className="text-xs text-outline dark:text-[#90CAF9] mt-1 leading-5">
              {pendingStatus === 'Cancelled'
                ? 'Status pesanan ini belum lunas. Jika Anda sudah transfer, kirim bukti pembayaran agar admin memverifikasi dan mengubah status menjadi Diproses.'
                : 'Pembayaran belum terdeteksi. Selesaikan pembayaran, atau kirim bukti transfer bila sudah membayar.'}
            </Text>

            {lastOrderId ? (
              <View className="w-full bg-surfaceContainerLow dark:bg-[#0F172A] p-3 rounded-[16px] my-3 gap-1.5">
                <View className="flex-row justify-between">
                  <Text className="text-xs text-outline dark:text-[#90CAF9]">Kode Pesanan</Text>
                  <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">{lastOrderId}</Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-xs text-outline dark:text-[#90CAF9]">Status</Text>
                  <Text className="text-xs font-bold text-primary">{liveStatus?.status || pendingStatus}</Text>
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={handleOpenProofUpload}
              activeOpacity={0.85}
              className="bg-primary w-full py-3 rounded-[16px] items-center justify-center flex-row gap-2 mt-1"
            >
              <MaterialIcons name="receipt-long" size={16} color="#FFFFFF" />
              <Text className="text-white font-bold text-sm">Kirim Bukti Pembayaran</Text>
            </TouchableOpacity>

            <View className="flex-row gap-2 w-full mt-2">
              <TouchableOpacity
                onPress={handleCheckAgain}
                activeOpacity={0.85}
                className="flex-1 py-2.5 rounded-[16px] items-center border border-outlineVariant"
              >
                <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-xs">Cek Status</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowPendingModal(false);
                  router.replace('/(tabs)/history');
                }}
                activeOpacity={0.85}
                className="flex-1 py-2.5 rounded-[16px] items-center border border-outlineVariant"
              >
                <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-xs">Riwayat</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => {
                setShowPendingModal(false);
                router.replace('/(tabs)');
              }}
              className="mt-3"
            >
              <Text className="text-xs text-outline dark:text-[#90CAF9]">Kembali ke Beranda</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL CONFIRMATION */}
      <Modal visible={showConfirmModal} transparent animationType="fade">
        <View className="flex-1 bg-black/60 items-center justify-center p-6">
          <View className="bg-surface dark:bg-[#1E293B] rounded-[24px] p-6 w-full max-w-sm shadow-2xl">
            <Text className="text-xl font-black text-onSurface dark:text-[#E3F2FD] mb-2">Konfirmasi Pembelian</Text>
            <Text className="text-md text-onSurfaceVariant dark:text-[#90CAF9] mb-6">
              Apakah Anda yakin ingin melanjutkan pembelian produk ini dengan total{' '}
              <Text className=" text-lg font-bold ">
                Rp.{totalPayment?.toLocaleString('id-ID') ?? 0}
              ?
              </Text>
            </Text>
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => setShowConfirmModal(false)}
                className="flex-1 py-3.5 rounded-[16px] items-center border border-outlineVariant"
              >
                <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-sm">Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowConfirmModal(false);
                  executeCheckout();
                }}
                className="flex-1 bg-primary py-3.5 rounded-[16px] items-center"
              >
                <Text className="text-white font-bold text-sm">Ya, Beli</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL COURIER PICKER */}
      <Modal visible={showCourierModal} transparent animationType="slide">
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowCourierModal(false)}>
          <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 gap-3">
            <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-2">Pilih Opsi Pengiriman</Text>
            {couriers.map(c => (
              <TouchableOpacity
                key={c.id}
                onPress={() => {
                  setSelectedCourier(c);
                  setShowCourierModal(false);
                }}
                className={`p-4 rounded-[16px] border flex-row items-center justify-between ${selectedCourier.id === c.id ? 'border-primary bg-primary/5' : 'border-outlineVariant dark:border-[#334155]'}`}
              >
                <View>
                  <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{c.name}</Text>
                  <Text className="text-xs text-outline dark:text-[#90CAF9] mt-0.5">{c.estimate}</Text>
                </View>
                <Text className="font-bold text-sm text-primary">Rp {c.price.toLocaleString('id-ID')}</Text>
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* MODAL PAYMENT PICKER */}
      <Modal visible={showPaymentModal} transparent animationType="slide">
        <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowPaymentModal(false)}>
          <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 max-h-[80%]">
            <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-4">Pilih Metode Pembayaran</Text>
            <ScrollView contentContainerStyle={{ gap: 10 }}>
              {paymentMethods.map(p => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => {
                    if (isLimitedMethod(p.id) && totalPayment > PAYMENT_LIMIT_IDR) {
                      alert(
                        'Metode Tidak Tersedia',
                        `${p.name} ${tr('dibatasi maksimal Rp')} ${PAYMENT_LIMIT_IDR.toLocaleString('id-ID')} ${tr('untuk pesanan ini. Pilih transfer bank atau kartu.')}`
                      );
                      return;
                    }
                    setSelectedPayment(p);
                    setShowPaymentModal(false);
                  }}
                  className={`p-4 rounded-[16px] border flex-row items-center gap-3 ${selectedPayment.id === p.id ? 'border-primary bg-primary/5' : 'border-outlineVariant dark:border-[#334155]'}`}
                >
                  <MaterialIcons name={p.icon} size={24} color="#2196F3" />
                  <View className="flex-1">
                    <Text className="text-xs text-outline">{p.group}</Text>
                    <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{p.name}</Text>
                  </View>
                  {selectedPayment.id === p.id && <MaterialIcons name="check-circle" size={20} color="#2196F3" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* MODAL ADDRESS PICKER */}
            <Modal visible={showAddressModal} transparent animationType="slide">
              <Pressable className="flex-1 justify-end bg-black/50" onPress={() => setShowAddressModal(false)}>
                <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 gap-3">
                  <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-2">Pilih Alamat Pengiriman</Text>
                  {addresses.length > 0 ? (
                    addresses.map(addr => {
                      const isSelected = selectedAddress && selectedAddress.id === addr.id;
                      return (
                        <TouchableOpacity
                          key={addr.id}
                          onPress={() => {
                            setSelectedAddress(addr);
                            setShowAddressModal(false);
                          }}
                          className={`p-4 rounded-[16px] border ${isSelected ? 'border-primary bg-primary/10' : 'border-outlineVariant dark:border-[#334155] bg-surfaceContainerLow dark:bg-[#0F172A]'}`}
                        >
                          <View className="flex-row items-center justify-between mb-1">
                            <View className="flex-row items-center gap-2">
                              <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{addr.name}</Text>
                              <View className={`px-2 py-0.5 rounded ${isSelected ? 'bg-primary' : 'bg-surfaceContainerHigh'}`}>
                                <Text className={`text-[10px] font-bold ${isSelected ? 'text-white' : 'text-outline'}`}>{addr.label}</Text>
                              </View>
                            </View>
                            {isSelected && <MaterialIcons name="check-circle" size={20} color="#2196F3" />}
                          </View>
                          <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-1" numberOfLines={2}>
                            {addr.detail}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <View className="items-center py-6">
                      <MaterialIcons name="location-off" size={48} color="#80756C" />
                      <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] mt-3 text-center">
                        Belum ada alamat tersimpan
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          setShowAddressModal(false);
                          router.push('/alamat-pengiriman');
                        }}
                        activeOpacity={0.8}
                        className="bg-primary px-6 py-2.5 rounded-[12px] mt-4"
                      >
                        <Text className="text-white font-bold text-xl px-10">Tambah Alamat</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </Pressable>
              </Pressable>
            </Modal>
    </View>
  );
}
