import React, { useCallback, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import Text from '../../components/Text.jsx';
import TextInput from '../../components/TextInput';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter, useFocusEffect } from 'expo-router';
import { TopAppBar } from '../../components/TopAppBar';
import ImageWithFallback from '../../components/ImageWithFallback';
import { getApiBaseUrl } from '../../lib/api';
import { petakanProdukApi } from '../../lib/product-map';
import { useThemeMode } from '../../store/theme-store';
import { T, useTranslatedText } from '../../store/language-store';

// Layar Kategori: daftar semua kategori produk dengan dropdown (accordion)
// berisi produk pada kategori tersebut.
export default function Kategori() {
  const router = useRouter();
  const isDark = useThemeMode();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);

  const tSearch = useTranslatedText('Cari kategori...');
  const tEmpty = useTranslatedText('Tidak ditemukan');
  const tNoProduk = useTranslatedText('Belum ada produk');
  const tRetry = useTranslatedText('Coba lagi');
  const tError = useTranslatedText('Gagal memuat kategori.');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const base = getApiBaseUrl();
      const [catRes, prodRes] = await Promise.all([
        fetch(`${base}/api/kategori`),
        fetch(`${base}/api/product`),
      ]);
      if (!catRes.ok) throw new Error('Gagal memuat kategori.');
      const catData = await catRes.json();
      const prodData = prodRes.ok ? await prodRes.json() : [];
      setCategories(Array.isArray(catData) ? catData : []);
      setProducts(petakanProdukApi(prodData, base));
    } catch {
      setError('Gagal memuat kategori.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  const filteredCategories = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (k) =>
        String(k.nama || '').toLowerCase().includes(term) ||
        String(k.slug || '').toLowerCase().includes(term)
    );
  }, [categories, query]);

  const productsByCategory = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (!p.categorySlug) continue;
      if (!map.has(p.categorySlug)) map.set(p.categorySlug, []);
      map.get(p.categorySlug).push(p);
    }
    return map;
  }, [products]);

  const openProduct = (p) => {
    if (!p?.slug) return;
    router.push(`/detail?slug=${encodeURIComponent(p.slug)}`);
  };

  const iconColor = isDark ? '#90CAF9' : '#0D47A1';
  const chevronColor = isDark ? '#9CA3AF' : '#80756C';
  const borderClass = 'border-outlineVariant dark:border-[#334155]';

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Kategori" mode="medium" />

      <View className="px-4 pb-3">
        <View
          className={`flex-row items-center px-3 rounded-full border ${borderClass} bg-surfaceContainerLow dark:bg-[#1E293B]`}
          style={{ height: 44 }}
        >
          <MaterialIcons name="search" size={20} color={chevronColor} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tSearch}
            placeholderTextColor={isDark ? '#9CA3AF' : '#80756C'}
            className="flex-1 ml-2 text-sm text-onSurface dark:text-[#E3F2FD]"
          />
        </View>
      </View>

      {loading && categories.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={iconColor} />
        </View>
      ) : error && categories.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mb-3">
            {tError}
          </Text>
          <TouchableOpacity
            onPress={() => load(false)}
            accessibilityRole="button"
            className="px-4 py-2 rounded-full bg-primary"
          >
            <Text className="text-xs font-bold text-onPrimary">{tRetry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 10 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={iconColor} />
          }
        >
          {filteredCategories.length === 0 ? (
            <View className="items-center py-10">
              <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9]">{tEmpty}</Text>
            </View>
          ) : (
            filteredCategories.map((k) => {
              const isOpen = expanded === k.slug;
              const list = productsByCategory.get(k.slug) || [];
              return (
                <View
                  key={k.id_kategori || k.slug}
                  className={`rounded-[16px] border ${borderClass} bg-white dark:bg-[#1E293B] overflow-hidden`}
                >
                  <TouchableOpacity
                    onPress={() => setExpanded(isOpen ? null : k.slug)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isOpen }}
                    className={`flex-row items-center justify-between px-4 py-4 ${borderClass} ${
                      isOpen ? 'border-b' : ''
                    }`}
                  >
                    <Text className="flex-1 text-[15px] font-bold text-onSurface dark:text-[#E3F2FD]">
                      {k.nama}
                    </Text>
                    <MaterialIcons
                      name={isOpen ? 'expand-less' : 'expand-more'}
                      size={22}
                      color={chevronColor}
                    />
                  </TouchableOpacity>

                  {isOpen ? (
                    <View>
                      {k.deskripsi ? (
                        <Text className="px-4 pt-3 text-xs text-onSurfaceVariant dark:text-[#90CAF9]">
                          {k.deskripsi}
                        </Text>
                      ) : null}
                      {list.length === 0 ? (
                        <Text className="px-4 py-4 text-sm text-onSurfaceVariant dark:text-[#90CAF9]">
                          {tNoProduk}
                        </Text>
                      ) : (
                        list.map((p, idx) => (
                          <TouchableOpacity
                            key={`${k.slug}-${p.id ?? idx}`}
                            onPress={() => openProduct(p)}
                            activeOpacity={0.8}
                            accessibilityRole="button"
                            className={`flex-row items-center px-4 py-3 ${borderClass} ${
                              idx > 0 ? 'border-t' : ''
                            }`}
                          >
                            <View className="w-12 h-12 rounded-[10px] bg-white dark:bg-[#0F172A] items-center justify-center overflow-hidden">
                              <ImageWithFallback
                                uri={p.image}
                                style={{ width: '100%', height: '100%' }}
                                contentFit="contain"
                              />
                            </View>
                            <View className="flex-1 ml-3">
                              <Text
                                className="text-[10px] uppercase font-semibold text-onSurfaceVariant dark:text-[#90CAF9]"
                                numberOfLines={1}
                              >
                                {p.brand}
                              </Text>
                              <Text
                                className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]"
                                numberOfLines={2}
                              >
                                {p.name}
                              </Text>
                              <Text className="text-sm font-extrabold text-primary dark:text-[#90CAF9] mt-0.5">
                                Rp {p.price.toLocaleString('id-ID')}
                              </Text>
                            </View>
                            <MaterialIcons name="chevron-right" size={20} color={chevronColor} />
                          </TouchableOpacity>
                        ))
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
          <View style={{ height: 8 }} />
        </ScrollView>
      )}
    </View>
  );
}
