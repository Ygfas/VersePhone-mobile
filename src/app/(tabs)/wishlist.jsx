import React, { useState } from 'react';
import { View, ScrollView, Text, TextInput, TouchableOpacity } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TopAppBar } from '../../components/TopAppBar';
import ImageWithFallback from '../../components/ImageWithFallback';
import { useWishlist, removeFromWishlist } from '../../store/wishlist';
import { T, useTranslatedText } from '../../store/language-store';
import { useRouter } from 'expo-router';
import { useAuth } from '../../store/auth';
import { useThemeMode } from '../../store/theme-store';
import { getApiBaseUrl } from '../../lib/api';

// Gambar wishlist: pakai URL tersimpan; kalau kosong/relatif (item lama),
// turunkan dari id produk supaya thumbnail tetap tampil.
function wishlistImageUri(item) {
  const raw = item?.image;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.startsWith('/') ? `${getApiBaseUrl()}${raw}` : raw;
  }
  const m = String(item?.id || '').match(/^product-(\d+)$/);
  return m ? `${getApiBaseUrl()}/api/product/image/${m[1]}` : null;
}

// Kartu wishlist grid 2 kolom dengan gaya Neumorphism & card bisa diklik ke detail
function WishlistCard({ item }) {
  const router = useRouter();

  const handleNavigate = () => {
    // Item wishlist lama hanya menyimpan id ("product-4"/4) tanpa slug.
    // Buang prefix "product-" agar server bisa mencari lewat id_produk.
    const target = item.slug || String(item.id || '').replace(/^product-/, '');
    if (!target) return;
    router.push(`/detail?slug=${encodeURIComponent(target)}`);
  };

  const handleRemove = () => {
    removeFromWishlist(item.id);
  };

  return (
    <TouchableOpacity
      onPress={handleNavigate}
      activeOpacity={0.9}
      className="w-[100%] bg-white dark:bg-[#1E293B] border border-gray-100 dark:border-slate-800 rounded-[16px] overflow-hidden mb-4 shadow-md elevation-2"
    >
      {/* Container gambar dengan background putih */}
      <View className="w-full aspect-square relative bg-white dark:bg-[#1E293B] items-center justify-center p-3">
        <ImageWithFallback
          uri={wishlistImageUri(item)}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
        />
        {/* Tombol like warna biru di atas kiri */}
        <TouchableOpacity
          onPress={handleRemove}
          activeOpacity={0.8}
          className="absolute top-2 left-2 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-800/90 shadow-sm items-center justify-center border border-blue-100 dark:border-slate-700"
        >
          <Ionicons name="heart" size={16} color="#2196F3" />
        </TouchableOpacity>
      </View>

      <View className="p-3 bg-white dark:bg-[#1E293B]">
        <Text className="text-[10px] text-blue-500 dark:text-[#90CAF9] font-bold uppercase tracking-wider">
          {item.brand || 'Verse'}
        </Text>
        <Text className="text-xs text-onSurface dark:text-[#E3F2FD] font-bold mt-1" numberOfLines={2}>
          {item.name}
        </Text>
        <Text className="text-sm font-extrabold text-primary dark:text-[#90CAF9] mt-2">
          {item.price || 'Rp 0'}
        </Text>

        {/* Tombol buka detail (variant warna/RAM dipilih di sana) */}
        <TouchableOpacity
          onPress={handleNavigate}
          activeOpacity={0.8}
          className="mt-3 w-full py-2.5 rounded-[12px] bg-blue-50 dark:bg-slate-700 flex-row items-center justify-center gap-1.5 border border-blue-100 dark:border-slate-600"
        >
          <Ionicons name="eye-outline" size={16} color="#2196F3" />
          <Text className="text-[11px] font-bold text-blue-600 dark:text-blue-300">
            <T>Lihat Detail</T>
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export default function Wishlist() {
  const items = useWishlist();
  const auth = useAuth();
  const user = auth?.user;
  const router = useRouter();
  const isDark = useThemeMode();
  const [query, setQuery] = useState('');
  const tTitle = useTranslatedText('Wishlist Kosong');
  const tDesc = useTranslatedText('Ketuk ikon hati di halaman detail produk untuk menyimpannya di sini.');
  const tCari = useTranslatedText('Cari di wishlist...');
  const tTersimpan = useTranslatedText('Produk tersimpan');
  const tNoResult = useTranslatedText('Tidak ada hasil');
  const tNoResultDesc = useTranslatedText('Coba kata kunci lain atau hapus pencarian.');

  // Pencarian lokal: nama produk + brand, tanpa memanggil server.
  const term = query.trim().toLowerCase();
  const visibleItems = term
    ? items.filter((item) => `${item.name || ''} ${item.brand || ''}`.toLowerCase().includes(term))
    : items;

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Wishlist" />

      {!user ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 100 }}>
          <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center shadow-inner">
            <MaterialIcons name="lock" size={44} color="#2196F3" />
          </View>
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">Silakan Login</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            Login terlebih dahulu untuk menyimpan produk ke wishlist Anda.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
            className="mt-6 bg-primary px-6 py-3.5 rounded-[16px] shadow-md flex-row items-center justify-center gap-2 self-center flex-shrink-0"
          >
            <MaterialIcons name="login" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-base">Masuk</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 100 }}>
          <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center shadow-inner">
            <MaterialIcons name="favorite-border" size={44} color="#2196F3" />
          </View>
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">{tTitle}</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            {tDesc}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Pencarian wishlist — kaca tipis di atas latar terang */}
          <View className="px-1 mb-3">
            <View className="flex-row items-center bg-white/85 dark:bg-[#1E293B]/85 border border-white dark:border-[#334155] rounded-full px-4 shadow-sm">
              <MaterialIcons name="search" size={20} color={isDark ? '#E3F2FD' : '#80756C'} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={tCari}
                placeholderTextColor={isDark ? '#9CA3AF' : '#79747E'}
                className="flex-1 ml-2 py-2.5 text-sm text-onSurface dark:text-[#E3F2FD]"
                returnKeyType="search"
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')} className="p-1.5">
                  <MaterialIcons name="close" size={18} color={isDark ? '#9CA3AF' : '#80756C'} />
                </TouchableOpacity>
              ) : null}
            </View>
            <Text className="text-[11px] font-semibold text-onSurfaceVariant dark:text-[#90CAF9] mt-2 px-1">
              {visibleItems.length} {tTersimpan}
            </Text>
          </View>

          {visibleItems.length === 0 ? (
            <View className="items-center justify-center px-6 py-14">
              <View className="w-20 h-20 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center shadow-inner">
                <MaterialIcons name="search-off" size={38} color="#2196F3" />
              </View>
              <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mt-4">{tNoResult}</Text>
              <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-1 leading-5">
                {tNoResultDesc}
              </Text>
              <TouchableOpacity
                onPress={() => setQuery('')}
                activeOpacity={0.85}
                className="mt-4 bg-primary px-5 py-2.5 rounded-full"
              >
                <Text className="text-white text-xs font-bold">
                  <T>Hapus Pencarian</T>
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="flex-row flex-wrap justify-between">
              {visibleItems.map((item) => (
                <View
                  key={item.id}
                  className="w-[48.5%] px-1"
                >
                  <WishlistCard item={item} />
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}