import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView} from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Clipboard from 'expo-clipboard';
import { TopAppBar } from '../components/TopAppBar';
import GlassCard from '../components/GlassCard';
import { useThemeMode } from '../store/theme-store';
import { useAuth, getAuthHeaders } from '../store/auth';
import { getApiBaseUrl } from '../lib/api';
import { paymentLabel, isCod } from '../lib/payment-labels';
import { formatDateTimeId } from '../lib/format';
import { T, useTranslatedText } from '../store/language-store';

const TYPE_META = {
  order_pending: { icon: 'schedule', wrap: 'bg-amber-100 dark:bg-amber-950/40', color: '#B45309' },
  order_paid: { icon: 'verified', wrap: 'bg-emerald-100 dark:bg-emerald-950/40', color: '#047857' },
  order_process: { icon: 'inventory-2', wrap: 'bg-sky-100 dark:bg-sky-950/40', color: '#0369A1' },
  order_shipped: { icon: 'local-shipping', wrap: 'bg-indigo-100 dark:bg-indigo-950/40', color: '#4338CA' },
  order_delivered: { icon: 'check-circle', wrap: 'bg-emerald-100 dark:bg-emerald-950/40', color: '#047857' },
  order_cancelled: { icon: 'cancel', wrap: 'bg-rose-100 dark:bg-rose-950/40', color: '#BE123C' },
  order_created: { icon: 'receipt-long', wrap: 'bg-sky-100 dark:bg-sky-950/40', color: '#0369A1' },
  pengumuman: { icon: 'campaign', wrap: 'bg-sky-100 dark:bg-sky-950/40', color: '#0369A1' },
  payment_review: { icon: 'fact-check', wrap: 'bg-amber-100 dark:bg-amber-950/40', color: '#B45309' },
  low_stock: { icon: 'inventory-2', wrap: 'bg-rose-100 dark:bg-rose-950/40', color: '#BE123C' },
};

// Satu baris notifikasi. Judul & isi pengumuman berasal dari DB, jadi
// diterjemahkan lewat hook (otomatis ikut berubah saat bahasa diganti).
function NotificationRow({ item, onOpen, isDark }) {
  const meta = TYPE_META[item.type] || TYPE_META.order_pending;
  const title = useTranslatedText(item.title);
  // Body pesanan berisi nama produk + harga, tidak perlu diterjemahkan.
  const body = useTranslatedText(item.type === 'pengumuman' ? item.body : '');

  return (
    <TouchableOpacity
      onPress={() => onOpen(item)}
      activeOpacity={0.85}
      accessibilityRole="button"
      className={`flex-row items-start p-4 mb-3 rounded-[16px] border ${
        item.isRead
          ? 'bg-white dark:bg-[#1E293B] border-outlineVariant dark:border-[#334155]'
          : 'bg-primary/5 dark:bg-[#1E3A5F]/40 border-primary/40 dark:border-[#90CAF9]/40'
      }`}
    >
      <View className={`w-11 h-11 rounded-full items-center justify-center mr-3 ${meta.wrap}`}>
        <MaterialIcons name={meta.icon} size={22} color={meta.color} />
      </View>
      <View className="flex-1">
        <Text
          className={`text-[15px] text-onSurface dark:text-[#E3F2FD] ${
            item.isRead ? 'font-medium' : 'font-bold'
          }`}
        >
          {title || item.title}
        </Text>
        <Text className="text-[13px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1" numberOfLines={2}>
          {body || item.body}
        </Text>
        <Text className="text-[11px] text-outline dark:text-[#90CAF9]/70 mt-1.5">
          {item.detail} {item.timestamp ? `· ${formatDateTimeId(item.timestamp)}` : ''}
        </Text>
      </View>
      <View className="items-end ml-2">
        {!item.isRead && <View className="w-2 h-2 rounded-full bg-primary mb-1.5" />}
        <MaterialIcons name="chevron-right" size={18} color={isDark ? '#90CAF9' : '#80756C'} />
      </View>
    </TouchableOpacity>
  );
}

export default function Notifikasi() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const listEndpoint = isAdmin ? '/api/dashboard/notifications?structured=1' : '/api/notifications';
  const readEndpoint = isAdmin ? '/api/dashboard/notifications/read' : '/api/notifications/read';

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [copied, setCopied] = useState(false);

  // Judul/isi notifikasi berasal dari DB (pengumuman admin + status pesanan).
  // Baris daftar memakai NotificationRow; modal detail butuh hook sendiri.
  const detailTitle = useTranslatedText(detailItem?.title || '');
  const detailBody = useTranslatedText(
    detailItem?.type === 'pengumuman' ? detailItem?.body || '' : ''
  );

  const load = useCallback(async (isRefresh = false) => {
    if (!user) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${getApiBaseUrl()}${listEndpoint}`, {
        headers: getAuthHeaders(),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems(data.items || []);
        setUnreadCount(Number(data.unreadCount || 0));
      } else {
        setError(data.error || `Gagal memuat notifikasi (HTTP ${res.status})`);
      }
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, listEndpoint]);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  const markRead = async (keys) => {
    if (!keys.length) return;
    setItems((prev) => prev.map((n) => (keys.includes(n.key) ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - keys.length));
    try {
      await fetch(`${getApiBaseUrl()}${readEndpoint}`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ keys }),
      });
    } catch {
      // status baca akan tersinkron lagi saat refresh berikutnya
    }
  };

  const markAll = () => {
    const keys = items.filter((n) => !n.isRead).map((n) => n.key);
    if (!keys.length) return;
    markRead(keys);
  };

  // Klik kartu = buka detail (tidak langsung lompat ke riwayat).
  const openDetail = (item) => {
    if (!item.isRead) markRead([item.key]);
    setCopied(false);
    setDetailItem(item);
  };

  const closeDetail = () => setDetailItem(null);

  const orderCode = detailItem?.orderCode
    || (detailItem?.detail ? String(detailItem.detail).replace(/^Pesanan\s+/i, '').trim() : null);

  const copyCode = async () => {
    if (!orderCode) return;
    try {
      await Clipboard.setStringAsync(orderCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard tidak tersedia
    }
  };

  const goToTarget = () => {
    const item = detailItem;
    closeDetail();
    if (!item) return;
    if (isAdmin) {
      const route = String(item.target?.route || '/(admin)/notifikasi').replace(/\/\d+$/, '');
      router.push(route);
      return;
    }
    router.navigate('/history');
  };

  const renderItem = ({ item }) => (
    <NotificationRow item={item} onOpen={openDetail} isDark={isDark} />
  );

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar
        title="Notifikasi"
        leftIcon="arrow-back"
        rightIcon={unreadCount > 0 ? 'done-all' : undefined}
        onRightPress={markAll}
      />

      {!user ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 100 }}>
          <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center">
            <MaterialIcons name="lock" size={44} color="#2196F3" />
          </View>
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5"><T>Silakan Login</T></Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            <T>Login untuk melihat pembaruan status pesanan Anda.</T>
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
            className="mt-6 bg-primary px-6 py-3.5 rounded-[16px] shadow-md flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="login" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-base"><T>Masuk</T></Text>
          </TouchableOpacity>
        </View>
      ) : loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#2196F3" />
          <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-3">Memuat notifikasi...</Text>
        </View>
      ) : error && items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 80 }}>
          <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center">
            <MaterialIcons name="cloud-off" size={44} color="#2196F3" />
          </View>
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">Gagal memuat notifikasi</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            {error}
          </Text>
          <TouchableOpacity
            onPress={() => load(false)}
            activeOpacity={0.8}
            className="mt-6 bg-primary px-6 py-3 rounded-[16px] flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="refresh" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-base">Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor="#2196F3"
              colors={['#2196F3']}
            />
          }
          ListHeaderComponent={
            unreadCount > 0 ? (
              <TouchableOpacity onPress={markAll} activeOpacity={0.7} className="flex-row items-center self-end mb-3">
                <MaterialIcons name="done-all" size={16} color="#2196F3" />
                <Text className="text-xs font-bold text-primary dark:text-[#90CAF9] ml-1">
                  Tandai semua dibaca ({unreadCount})
                </Text>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={
            <View className="items-center justify-center pt-24 px-8">
              <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center">
                <MaterialIcons name="notifications-none" size={44} color="#2196F3" />
              </View>
              <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">Belum ada notifikasi</Text>
              <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
                Pembaruan status pesanan Anda akan muncul di sini.
              </Text>
              <TouchableOpacity
                onPress={() => router.navigate('/history')}
                activeOpacity={0.8}
                className="mt-6 bg-primary/10 dark:bg-[#1E3A5F] px-5 py-3 rounded-full flex-row items-center justify-center gap-2"
              >
                <MaterialIcons name="receipt-long" size={18} color="#2196F3" />
                <Text className="text-primary dark:text-[#90CAF9] font-bold text-sm">Lihat Riwayat Pesanan</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* DETAIL NOTIFIKASI (kaca + neumorf) */}
      <Modal visible={!!detailItem} transparent animationType="fade" onRequestClose={closeDetail}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(6,14,26,0.5)', justifyContent: 'flex-end' }}
          onPress={closeDetail}
        >
          <Pressable onPress={() => {}}>
            <View className="px-3 pb-8">
              <GlassCard isDark={isDark} radius={24} contentStyle={{ padding: 18 }}>
                <View className="items-center mb-3">
                  <View className={`w-10 h-1 rounded-full ${isDark ? 'bg-[#334155]' : 'bg-[#C9DDF1]'}`} />
                </View>

                <View className="flex-row items-start">
                  <View className={`w-12 h-12 rounded-full items-center justify-center mr-3 ${
                    (TYPE_META[detailItem?.type] || TYPE_META.order_pending).wrap
                  }`}>
                    <MaterialIcons
                      name={(TYPE_META[detailItem?.type] || TYPE_META.order_pending).icon}
                      size={24}
                      color={(TYPE_META[detailItem?.type] || TYPE_META.order_pending).color}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[16px] font-bold text-onSurface dark:text-[#E3F2FD] leading-6">
                      {detailTitle || detailItem?.title}
                    </Text>
                    {detailItem?.timestamp ? (
                      <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1">
                        {formatDateTimeId(detailItem.timestamp)}
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity onPress={closeDetail} style={{ padding: 6 }}>
                    <MaterialIcons name="close" size={20} color={isDark ? '#E3F2FD' : '#0D47A1'} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ maxHeight: 190 }} className="mt-3">
                  <Text className="text-[13px] leading-6 text-onSurfaceVariant dark:text-[#CADCFC]">
                    {detailBody || detailItem?.body}
                  </Text>
                  {detailItem?.detail ? (
                    <Text className="text-[12px] text-onSurface dark:text-[#E3F2FD] mt-2">
                      {detailItem.detail}
                    </Text>
                  ) : null}
                </ScrollView>

                {orderCode ? (
                  <TouchableOpacity
                    onPress={copyCode}
                    activeOpacity={0.8}
                    className={`mt-4 flex-row items-center justify-between rounded-[14px] px-3.5 py-3 border ${
                      isDark ? 'bg-[#111C2D] border-[#243449]' : 'bg-white border-[#DCE9F6]'
                    }`}
                  >
                    <View>
                      <Text className="text-[10px] uppercase tracking-wider text-onSurfaceVariant dark:text-[#90CAF9]">
                        Kode Pesanan
                      </Text>
                      <Text className="text-[14px] font-bold text-onSurface dark:text-[#E3F2FD] mt-0.5">
                        {orderCode}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <MaterialIcons
                        name={copied ? 'check' : 'content-copy'}
                        size={18}
                        color={copied ? '#047857' : '#2196F3'}
                      />
                      <Text
                        className={`text-[11px] font-semibold ml-1.5 ${
                          copied ? 'text-emerald-700 dark:text-emerald-300' : 'text-primary dark:text-[#90CAF9]'
                        }`}
                      >
                        {copied ? 'Disalin' : 'Salin'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}

                {detailItem?.metode ? (
                  <View
                    className={`mt-2 flex-row items-center gap-2 rounded-[14px] px-3.5 py-2.5 border ${
                      isDark ? 'bg-[#111C2D] border-[#243449]' : 'bg-white border-[#DCE9F6]'
                    }`}
                  >
                    <MaterialIcons
                      name={isCod(detailItem.metode) ? 'local-shipping' : 'payment'}
                      size={16}
                      color="#2196F3"
                    />
                    <Text className="text-[10px] uppercase tracking-wider text-onSurfaceVariant dark:text-[#90CAF9]">
                      Pembayaran
                    </Text>
                    <Text className="text-[12px] font-bold text-onSurface dark:text-[#E3F2FD] ml-auto">
                      {paymentLabel(detailItem.metode)}
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  onPress={goToTarget}
                  activeOpacity={0.85}
                  className="mt-4 h-[50px] rounded-full items-center justify-center flex-row bg-primary"
                  style={{ shadowColor: '#1976D2', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}
                >
                  <MaterialIcons
                    name={isAdmin ? 'open-in-new' : 'receipt-long'}
                    size={19}
                    color="#FFFFFF"
                  />
                  <Text className="text-white font-bold text-[14px] ml-2">
                    {isAdmin ? 'Buka Halaman Terkait' : 'Lihat Riwayat Pesanan'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={closeDetail} activeOpacity={0.7} className="mt-2.5 h-[44px] items-center justify-center">
                  <Text className="text-[13px] font-semibold text-onSurfaceVariant dark:text-[#90CAF9]">
                    Tutup
                  </Text>
                </TouchableOpacity>
              </GlassCard>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
