import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TopAppBar } from '../components/TopAppBar';
import { useAuth, getAuthHeaders } from '../store/auth';
import { getApiBaseUrl } from '../lib/api';
import { formatDateTimeId } from '../lib/format';

const TYPE_META = {
  order_pending: { icon: 'schedule', wrap: 'bg-amber-100 dark:bg-amber-950/40', color: '#B45309' },
  order_paid: { icon: 'verified', wrap: 'bg-emerald-100 dark:bg-emerald-950/40', color: '#047857' },
  order_process: { icon: 'inventory-2', wrap: 'bg-sky-100 dark:bg-sky-950/40', color: '#0369A1' },
  order_shipped: { icon: 'local-shipping', wrap: 'bg-indigo-100 dark:bg-indigo-950/40', color: '#4338CA' },
  order_delivered: { icon: 'check-circle', wrap: 'bg-emerald-100 dark:bg-emerald-950/40', color: '#047857' },
  order_cancelled: { icon: 'cancel', wrap: 'bg-rose-100 dark:bg-rose-950/40', color: '#BE123C' },
  order_created: { icon: 'receipt-long', wrap: 'bg-sky-100 dark:bg-sky-950/40', color: '#0369A1' },
  payment_review: { icon: 'fact-check', wrap: 'bg-amber-100 dark:bg-amber-950/40', color: '#B45309' },
  low_stock: { icon: 'inventory-2', wrap: 'bg-rose-100 dark:bg-rose-950/40', color: '#BE123C' },
};

export default function Notifikasi() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
  const listEndpoint = isAdmin ? '/api/dashboard/notifications?structured=1' : '/api/notifications';
  const readEndpoint = isAdmin ? '/api/dashboard/notifications/read' : '/api/notifications/read';

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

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

  const handleOpen = (item) => {
    if (!item.isRead) markRead([item.key]);
    let route = item.target?.route || (isAdmin ? '/(admin)/notifikasi' : '/history');
    // Route admin dari API memakai id (mis. /(admin)/invoice/52), sedangkan
    // layar mobile hanya punya daftar — buang segmen id agar tidak unmatched.
    if (isAdmin) route = route.replace(/\/\d+$/, '');
    router.push(route);
  };

  const markAll = () => {
    const keys = items.filter((n) => !n.isRead).map((n) => n.key);
    if (!keys.length) return;
    markRead(keys);
  };

  const renderItem = ({ item }) => {
    const meta = TYPE_META[item.type] || TYPE_META.order_pending;

    return (
      <TouchableOpacity
        onPress={() => handleOpen(item)}
        activeOpacity={0.8}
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
            {item.title}
          </Text>
          <Text className="text-[13px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1" numberOfLines={2}>
            {item.body}
          </Text>
          <Text className="text-[11px] text-outline dark:text-[#90CAF9]/70 mt-1.5">
            {item.detail} {item.timestamp ? `· ${formatDateTimeId(item.timestamp)}` : ''}
          </Text>
        </View>
        {!item.isRead && <View className="w-2 h-2 rounded-full bg-primary mt-1.5 ml-2" />}
      </TouchableOpacity>
    );
  };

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
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">Silakan Login</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            Login untuk melihat pembaruan status pesanan Anda.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
            className="mt-6 bg-primary px-6 py-3.5 rounded-[16px] shadow-md flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="login" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-base">Masuk</Text>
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
                onPress={() => router.push('/history')}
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
    </View>
  );
}
