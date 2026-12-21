/* eslint-disable react-hooks/refs */
import React, { useState, useRef, useEffect } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Modal, Pressable, Share, Animated, Easing } from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createURL } from 'expo-linking';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWishlist, addToWishlist, removeFromWishlist } from '../store/wishlist';
import { addToCart, removeFromCart, updateCartQty, getCart } from '../store/cart';
import { useAuth } from '../store/auth';
import { useThemeMode } from '../store/theme-store';
import { tr, useTranslatedText, useAiTranslatedText } from '../store/language-store';
import { IconButton } from '../components/Button';
import ProductReviews from '../components/ProductReviews';
import GlassCard from '../components/GlassCard';
import ImageWithFallback from '../components/ImageWithFallback';
import { getApiBaseUrl, pesanErrorStatus } from '../lib/api';
import { slugify, hargaKeRupiah, resolveProductImage } from '../lib/product-map';
import { useVerseAlert } from '../hooks/useVerseAlert';
import { buatDeskripsiProduk } from '../lib/deskripsi-produk';

export default function Detail() {
  const isDark = useThemeMode();
  const router = useRouter();
  const { alert } = useVerseAlert();
  const { slug } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedRam, setSelectedRam] = useState(null);
  const [selectedRom, setSelectedRom] = useState(null);
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [showBuySheet, setShowBuySheet] = useState(false);
  const [cartQty, setCartQty] = useState(1);
  const [buyQty, setBuyQty] = useState(1);
  const auth = useAuth();
  const user = auth?.user;

  // State for product detail from API
  const [product, setProduct] = useState(null);
  const [rekomendasi, setRekomendasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  const fetchProduct = async () => {
    if (!slug) {
      setLoading(false);
      setError('Produk tidak ditemukan');
      return;
    }

    // Item wishlist lama bisa saja hanya menyimpan id ("product-4" / "4").
    const lookup = String(slug).replace(/^product-/, '');
    const cacheKey = `verse_cache_product_detail_v3_${lookup}`;

    // Tampilkan cache segera, lalu SELALU ambil data terbaru di belakang
    // supaya gambar/spesifikasi lama yang rusak tidak tersimpan selamanya.
    let cached = null;
    try {
      const raw = await AsyncStorage.getItem(cacheKey);
      if (raw) {
        cached = JSON.parse(raw);
        setProduct(cached);
        if (cached.colors && cached.colors.length > 0) {
          setSelectedColor(cached.colors[0]);
        }
        setLoading(false);
      }
    } catch (_e) {
      // ignore cache read error
    }

    let lastErr;
    for (let i = 0; i < 3; i++) {
      try {
        if (!cached) setLoading(true);
        const API_URL = getApiBaseUrl();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(`${API_URL}/api/product/${encodeURIComponent(lookup)}`, { signal: controller.signal });
        clearTimeout(timeout);
        // Server bisa membalas halaman HTML (404 Next / proxy), bukan JSON.
        const data = await response.json().catch(() => null);

        if (response.ok && data) {
          setProduct(data);
          if (data.colors && data.colors.length > 0) {
            setSelectedColor(data.colors[0]);
          }
          AsyncStorage.setItem(cacheKey, JSON.stringify(data)).catch(() => {});
          setLoading(false);
          return;
        } else {
          if (!cached) {
            setError(data?.error || pesanErrorStatus(response.ok ? 404 : response.status));
            setLoading(false);
          }
          return;
        }
      } catch (err) {
        lastErr = err;
        console.error('Error fetching product detail:', err);
        if (i < 2) await delay(1000);
      }
    }

    if (cached) {
      // Tetap tampilkan cache saat jaringan bermasalah
      setLoading(false);
      return;
    }
    setError(lastErr?.message || 'Gagal terhubung ke server');
    setLoading(false);
  };

  useEffect(() => {
    fetchProduct();
    // fetchProduct sengaja hanya diikat ke slug; fungsi itu didefinisikan di
    // komponen dan berganti identitas tiap render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Produk lain untuk bagian "Produk Lainnya" (sumber: /api/product).
  useEffect(() => {
    if (!product?.id) return;
    let aktif = true;
    (async () => {
      try {
        const API_URL = getApiBaseUrl();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(`${API_URL}/api/product`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await res.json().catch(() => null);
        if (!aktif || !res.ok || !Array.isArray(data)) return;
        const list = data
          .map((item) => {
            const jenis = item?.jenis || item?.nama || '';
            return {
              id: item?.id_produk,
              brand: item?.nama || '',
              name: jenis,
              price: hargaKeRupiah(item?.harga),
              image: resolveProductImage(item?.gambar, API_URL),
              slug: slugify(jenis),
            };
          })
          .filter((x) => x.id !== product.id && x.slug);
        if (aktif) setRekomendasi(list.slice(0, 10));
      } catch {
        // rekomendasi opsional; abaikan kalau jaringan gagal
      }
    })();
    return () => {
      aktif = false;
    };
  }, [product?.id]);

  // Animasi bottom sheet (smooth, custom ease)
  const cartSheetAnim = useRef(new Animated.Value(0)).current;
  const cartBackdropAnim = useRef(new Animated.Value(0)).current;
  const buySheetAnim = useRef(new Animated.Value(0)).current;
  const buyBackdropAnim = useRef(new Animated.Value(0)).current;
  const SHEET_H = 620;

  useEffect(() => {
    if (showCartSheet) {
      Animated.parallel([
        Animated.timing(cartSheetAnim, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(cartBackdropAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCartSheet]);

  useEffect(() => {
    if (showBuySheet) {
      Animated.parallel([
        Animated.timing(buySheetAnim, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(buyBackdropAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBuySheet]);

  const closeCartSheet = () => {
    Animated.parallel([
      Animated.timing(cartSheetAnim, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(cartBackdropAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setShowCartSheet(false));
  };
  
  const closeBuySheet = () => {
    Animated.parallel([
      Animated.timing(buySheetAnim, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(buyBackdropAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setShowBuySheet(false));
  };
  
  const handleDirectBuy = () => {
    if (productStock <= 0) {
      alert('Stok Habis', 'Varian ini sedang tidak tersedia.');
      return;
    }
    if (!user) {
      alert(
        'Login Diperlukan',
        'Silakan login terlebih dahulu sebelum membeli produk.',
        [{ text: 'OK', onPress: () => router.push('/login') }]
      );
      return;
    }
      const numericPrice = selectedVariant?.price || (typeof product?.price === 'number' ? product.price : 21999000);
      closeBuySheet();
      router.push({
        pathname: '/checkout',
        params: {
          buyDirect: '1',
          id: String(product?.id || 1),
          id_detail_produk: String(selectedVariant?.id_detail_produk || product?.id_detail_produk || ''),
          name: productName,
          brand: productBrand,
          price: String(numericPrice),
          image: productImage,
          color: selectedColor,
          ram: effectiveRam,
          rom: effectiveRom,
          qty: String(buyQty),
        },
      });
    };

  const handleAddToCart = () => {
    if (productStock <= 0) {
      alert('Stok Habis', 'Varian ini sedang tidak tersedia.');
      return;
    }
    if (!user) {
      alert(
        'Login Diperlukan',
        'Silakan login terlebih dahulu sebelum memasukkan produk ke keranjang.',
        [{ text: 'OK', onPress: () => router.push('/login') }]
      );
      return;
    }
   const item = {
      id: product?.id || `product-${slug}`,
      id_detail_produk: selectedVariant?.id_detail_produk ?? product?.id_detail_produk,
      slug: slug,
      brand: productBrand,
      name: productName,
      price: selectedVariant?.price || product?.price || 21999000, // Simpan angka murni (number)
      image: productImage,
      color: selectedColor,
      ram: effectiveRam,
      rom: effectiveRom,
      qty: cartQty,
      stock: productStock,
    };
    const cartKey = `${item.id}-${item.color || 'default'}-${item.ram || ''}-${item.rom || ''}`;
    const prevQty = getCart().find((c) => (c.cartKey || c.id) === cartKey)?.qty || 0;
    addToCart(item);
    closeCartSheet();
    showSnackbar('Berhasil ditambahkan ke keranjang', () => {
      if (prevQty > 0) updateCartQty(cartKey, prevQty);
      else removeFromCart(cartKey);
    });
  };

  // Snackbar dengan aksi undo
  const [snackbar, setSnackbar] = useState(null); // { message, undoAction }
    const snackAnim = useRef(new Animated.Value(0)).current;
    const snackTimer = useRef(null);

    // Translated strings
    const tSelectColor = useTranslatedText('Select Color:');
    const tBuy = useTranslatedText('Buy');
    const tDetailSpec = useTranslatedText('Detail Spek');
    const tRemovedWishlist = useTranslatedText('Dihapus dari wishlist');
    const tAddedWishlist = useTranslatedText('Ditambahkan ke wishlist');
    const tUndo = useTranslatedText('Batal');
    const tDeskripsi = useTranslatedText('Deskripsi Produk');
    const tLainnya = useTranslatedText('Produk Lainnya');

    // Deskripsi panjang: teks dari admin, atau dibuat otomatis dari spesifikasi.
    const deskripsiMentah =
      (product?.deskripsi && String(product.deskripsi).trim()) || buatDeskripsiProduk(product);
    const deskripsiTampil = useAiTranslatedText(deskripsiMentah);

  const hideSnackbar = () => {
      if (snackTimer.current) clearTimeout(snackTimer.current);
      Animated.timing(snackAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
        setSnackbar(null)
      );
    };

    const showSnackbar = (message, undoAction) => {
      if (snackTimer.current) clearTimeout(snackTimer.current);
      snackAnim.setValue(0);
      setSnackbar({ message, undoAction });
      Animated.timing(snackAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      snackTimer.current = setTimeout(hideSnackbar, 3000);
    };

    // Derived product data from API or fallback
    const productName = product?.title || product?.brand || 'Produk';
    const productBrand = product?.brand || '';
    const productImage = (() => {
      const raw = product?.image;
      if (!raw) return null;
      if (raw.startsWith('data:')) return raw;
      if (raw.startsWith('http')) return raw;
      return `${getApiBaseUrl()}${raw}`;
    })();
    const productColors = (() => {
      const dariApi = Array.isArray(product?.colors) ? product.colors : [];
      const dariSpec = String(product?.specs?.['Pilihan Warna'] || '').replace(/^warna\s*/i, '').split(',');
      const namaList = [...new Set((dariApi.length ? dariApi : dariSpec).map((c) => String(c || '').trim()).filter(Boolean))];
      const palet = ['#3B82F6', '#1E293B', '#94A3B8', '#EF4444', '#10B981', '#F59E0B'];
      return namaList.map((name, i) => ({ name, hex: palet[i % palet.length] }));
    })();

    // Varian RAM/ROM: tiap varian punya id_detail_produk, harga & stok sendiri.
    const variants = (() => {
      const dariApi = Array.isArray(product?.variants) ? product.variants : [];
      if (dariApi.length > 0) {
        return dariApi.map((v) => ({
          id_detail_produk: v.id_detail_produk,
          RAM: String(v.RAM ?? '').trim(),
          ROM: String(v.ROM ?? '').trim(),
          price: Number(v.price ?? Math.round(Number(v.harga || 0) * 1000000)) || 0,
          stok: Number(v.stok ?? v.stock ?? 0),
        }));
      }
      // Fallback untuk cache detail lama (belum punya variants).
      return [{
        id_detail_produk: product?.id_detail_produk,
        RAM: String(product?.specs?.RAM || product?.RAM || '').replace(/\s*GB$/i, '').trim(),
        ROM: String(product?.specs?.['Internal Storage (ROM)'] || product?.ROM || product?.storage?.[0] || '').trim(),
        price: Number(product?.price) || 0,
        stok: Number(product?.stock ?? product?.stok ?? 0),
      }];
    })();
    const ramOptions = [...new Set(variants.map((v) => v.RAM).filter((r) => r && r !== '-'))];
    const defaultVariant = variants.find((v) => v.stok > 0) || variants[0];
    const effectiveRam = selectedRam && ramOptions.includes(selectedRam)
      ? selectedRam
      : (defaultVariant?.RAM && ramOptions.includes(defaultVariant.RAM)
        ? defaultVariant.RAM
        : (ramOptions[0] || ''));
    const romOptions = [
      ...new Set(
        variants
          .filter((v) => v.ROM && v.ROM !== '-' && (!effectiveRam || v.RAM === effectiveRam))
          .map((v) => v.ROM)
      ),
    ];
    const effectiveRom = selectedRom && romOptions.includes(selectedRom)
      ? selectedRom
      : (defaultVariant?.ROM && romOptions.includes(defaultVariant.ROM)
        ? defaultVariant.ROM
        : (romOptions[0] || ''));
    const selectedVariant =
      variants.find(
        (v) =>
          (!ramOptions.length || v.RAM === effectiveRam) &&
          (!romOptions.length || v.ROM === effectiveRom)
      ) || defaultVariant || variants[0];

    const productVariant = [effectiveRam, effectiveRom].filter(Boolean).join(' / ');
    const productPrice = selectedVariant?.price ? `Rp ${selectedVariant.price.toLocaleString('id-ID')}` : '-';
    const productStock = selectedVariant?.stok ?? product?.stock ?? product?.stok ?? 0;
    // Spesifikasi hanya dari API (tanpa nilai karangan) — baris kosong disembunyikan.
    const apiSpecs = product?.specs || {};
    const productSpecs = [
      { label: 'Brand', value: productBrand },
      { label: 'Model', value: productName },
      { label: 'Kategori', value: product?.kategori },
      { label: 'Processor', value: apiSpecs['Processor (SoC)'] },
      { label: 'RAM', value: effectiveRam ? `${effectiveRam} GB` : apiSpecs.RAM },
      { label: 'ROM / Storage', value: effectiveRom || apiSpecs['Internal Storage (ROM)'] },
      { label: 'Layar', value: apiSpecs.Layar },
      { label: 'Jaringan', value: apiSpecs.Jaringan },
      { label: 'Kamera Utama', value: apiSpecs['Kamera Belakang'] || apiSpecs['Kamera Utama'] },
      { label: 'Kamera Depan', value: apiSpecs['Kamera Depan'] || apiSpecs['Selfie Camera'] },
      { label: 'Baterai', value: apiSpecs['Kapasitas Baterai'] },
      { label: 'Pengisian Daya', value: apiSpecs['Daya Charging'] },
      { label: 'Sistem Operasi', value: apiSpecs['Sistem Operasi'] },
      { label: 'Pilihan Warna', value: productColors.map((c) => c.name).join(', ') },
    ].filter((row) => row.value && String(row.value).trim() && String(row.value).trim() !== '-');

    // Wishlist (tersimpan = bookmark bold, bisa dihapus) — ID sama dengan home screen agar sinkron
        const WISHLIST_ID = product?.id ? `product-${product.id}` : 'product-ultra';
    const wishlist = useWishlist();
    const saved = wishlist.some((i) => i.id === WISHLIST_ID);

    const toggleWishlist = () => {
       if (!user) {
         alert(
           'Login Diperlukan',
           'Silakan login terlebih dahulu sebelum menambahkan produk ke wishlist.',
           [{ text: 'OK', onPress: () => router.push('/login') }]
         );
         return;
       }
                 const item = {
                   id: WISHLIST_ID,
                   slug: slug,
                  brand: productBrand,
                  name: productName,
                  ram: productVariant,
                  price: productPrice,
                  image: productImage,
                  stock: productStock,
                };

        if (saved) {
          removeFromWishlist(WISHLIST_ID);
          showSnackbar(tRemovedWishlist, () => addToWishlist(item));
        } else {
          addToWishlist(item);
          showSnackbar(tAddedWishlist, () => removeFromWishlist(WISHLIST_ID));
        }
      };

    // Bagikan lewat share sheet native, sama seperti "Bagikan Aplikasi" di Akun
    const handleShare = async () => {
      const link = createURL(`/detail?slug=${String(slug).replace(/^product-/, '')}`);
      try {
        await Share.share({
          message: `Cek produk ini di VersePhone: ${productName} ${productVariant} - ${productPrice}\n${link}`,
          title: 'Bagikan Produk',
        });
      } catch {
        // abaikan share dibatalkan
      }
    };

    // Loading / Error state
    if (loading) {
      return (
        <View className="flex-1 bg-surface dark:bg-[#0F172A] pt-12 items-center justify-center">
          <Text className="text-onSurfaceVariant dark:text-[#90CAF9]">Memuat detail produk...</Text>
        </View>
      );
    }

    if (error || !product) {
      return (
        <View className="flex-1 bg-surface dark:bg-[#0F172A] pt-12 items-center justify-center px-4">
          <Text className="text-red-500 dark:text-red-300 text-center">{error || 'Produk tidak ditemukan'}</Text>
          <TouchableOpacity onPress={() => router.back()} className="mt-4 bg-primary rounded-full px-6 py-2">
            <Text className="text-white font-bold">Kembali</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View className="flex-1 bg-surface dark:bg-[#0F172A] pt-12">
        {/* Top App Bar */}
        <View className="flex-row items-center px-4 mb-4">
          <IconButton icon="arrow-back" size="m" onPress={() => router.back()} className="mr-2" />
          <View className="flex-1 flex-row items-center justify-end">
            <IconButton
              icon="compare-arrows"
              size="s"
              onPress={() => router.push(`/compare?id=${product.id}`)}
              className="mr-2"
            />
            <IconButton icon="share" size="s" onPress={handleShare} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 100, gap: 20 }} className="mx-4">

                  {/* Kartu produk — neumorph + kaca (GlassCard) */}
                  <GlassCard isDark={isDark} radius={20}>
                    {/* GAMBAR DI ATAS — contain + bg putih agar tidak terpotong */}
                    <View className="w-full h-[400px] bg-white dark:bg-[#0F172A] relative overflow-hidden items-center justify-center">
                                          <ImageWithFallback
                                            uri={productImage}
                                            style={{ width: '100%', height: '100%' }}
                                            contentFit="contain"
                                            className="bg-white"
                                          />
                                        </View>

                                        {/* KONTEN TEKS DI BAWAH GAMBAR */}
                    <View className="p-4 gap-1 border-t border-[#EDF3FB] dark:border-[#334155]">
                        <Text className="text-xs text-outline dark:text-[#E3F2FD] font-semibold tracking-wider uppercase">
                                        {productBrand}
                                      </Text>
                                      <Text className="text-lg text-onSurface dark:text-[#E3F2FD] font-bold mt-0.5" numberOfLines={2}>
                                        {productName}
                                      </Text>

                        {/* Harga di bawah jenis */}
                        <Text className="text-xl font-bold text-primary dark:text-[#90CAF9] mt-1.5">{productPrice}</Text>

                        {/* Stok */}
                        <Text className={`text-xs mt-1 ${productStock > 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-red-500'} font-medium`}>
                          {productStock > 0 ? `${tr('Stok')}: ${productStock} ${tr('unit')}` : tr('Stok habis')}
                        </Text>

                        {/* Select Color (3 Warna) */}
                                      {productColors.length > 0 && (
                                      <View className="mt-3">
                                        <Text className="text-xs text-outline dark:text-[#E3F2FD] mb-1.5 font-medium">{tSelectColor}</Text>
                          <View className="flex-row items-center gap-2 flex-wrap">
                            {productColors.map((c) => {
                              const isSelected = selectedColor === c.name;

                              return (
                                <TouchableOpacity
                                  key={c.name}
                                  onPress={() => setSelectedColor(c.name)}
                                  className={`flex-row items-center rounded-full ${isSelected ? 'bg-white/80 dark:bg-[#334155] p-1 pr-3' : 'p-1'
                                    }`}
                                >
                                  <View
                                    style={{ backgroundColor: c.hex }}
                                    className={`w-6 h-6 rounded-full border-2 ${isSelected ? 'border-white' : 'border-transparent'
                                      }`}
                                  />
                                  {isSelected && (
                                    <Text className="text-sm font-bold text-slate-700 dark:text-[#E3F2FD] ml-1.5">
                                      {c.name}
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                                      )}

                        {/* Pilihan Kapasitas RAM */}
                        {ramOptions.length > 0 && (
                        <View className="mt-3">
                          <Text className="text-xs text-outline dark:text-[#E3F2FD] mb-1.5 font-medium">Kapasitas RAM</Text>
                          <View className="flex-row flex-wrap gap-2">
                            {ramOptions.map((ram) => {
                              const isSelected = effectiveRam === ram;
                              const habis = !variants.some((v) => v.RAM === ram && v.stok > 0);
                              return (
                                <TouchableOpacity
                                  key={ram}
                                  disabled={habis}
                                  onPress={() => {
                                    setSelectedRam(ram);
                                    setSelectedRom(null);
                                  }}
                                  className={`px-3 py-1.5 rounded-full border ${isSelected ? 'bg-primary border-primary' : 'bg-white/70 dark:bg-[#0F172A]/60 border-white dark:border-[#334155]'}`}
                                  style={habis ? { opacity: 0.4 } : undefined}
                                >
                                  <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-onSurface dark:text-[#E3F2FD]'}`}>{ram}</Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        )}

                        {/* Pilihan Kapasitas ROM */}
                        {romOptions.length > 0 && (
                        <View className="mt-3">
                          <Text className="text-xs text-outline dark:text-[#E3F2FD] mb-1.5 font-medium">Kapasitas ROM</Text>
                          <View className="flex-row flex-wrap gap-2">
                            {romOptions.map((rom) => {
                              const isSelected = effectiveRom === rom;
                              const habis = !variants.some(
                                (v) => v.ROM === rom && (!effectiveRam || v.RAM === effectiveRam) && v.stok > 0
                              );
                              return (
                                <TouchableOpacity
                                  key={rom}
                                  disabled={habis}
                                  onPress={() => setSelectedRom(rom)}
                                  className={`px-3 py-1.5 rounded-full border ${isSelected ? 'bg-primary border-primary' : 'bg-white/70 dark:bg-[#0F172A]/60 border-white dark:border-[#334155]'}`}
                                  style={habis ? { opacity: 0.4 } : undefined}
                                >
                                  <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-onSurface dark:text-[#E3F2FD]'}`}>{rom}</Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                        )}
                    </View>
        </GlassCard>

        {/* Judul Detail Spek di luar/di atas Box */}
                        <View className="mt-2">
                          <Text className="text-lg text-onSurface dark:text-[#E3F2FD] font-bold mb-3">{tDetailSpec}</Text>

                  {/* Box Container Spek — daftar bersih di panel kaca */}
                  <GlassCard isDark={isDark} radius={16}>
                    {productSpecs.map((item, index) => {
                      const isLast = index === productSpecs.length - 1;
                      return (
                        <View
                          key={index}
                          className={`flex-row justify-between items-center py-3 px-3 ${isLast ? '' : 'border-b border-[#EDF3FB] dark:border-[#334155]'}`}
                        >
                          <Text className="text-sm font-medium text-blue-500 dark:text-[#90CAF9] flex-1">{item.label}</Text>
                          <Text className="text-sm font-semibold text-onSurface dark:text-[#E3F2FD] flex-1 text-right">
                            {item.value}
                          </Text>
                        </View>
                      );
                    })}
                  </GlassCard>
                </View>

        {/* DESKRIPSI PRODUK (teks panjang) */}
        {deskripsiMentah ? (
          <View>
            <Text className="text-lg text-onSurface dark:text-[#E3F2FD] font-bold mb-3">{tDeskripsi}</Text>
            <GlassCard isDark={isDark} radius={16}>
              <View className="p-4">
                {String(deskripsiTampil)
                  .replace(/\r\n/g, '\n')
                  .split(/\n{2,}/)
                  .map((par, i) => (
                    <Text
                      key={i}
                      translate={false}
                      className={`text-sm leading-6 text-onSurface dark:text-[#E3F2FD] ${i > 0 ? 'mt-3' : ''}`}
                    >
                      {par}
                    </Text>
                  ))}
              </View>
            </GlassCard>
          </View>
        ) : null}

        {/* ULASAN & RATING PRODUK */}
        {product?.id ? <ProductReviews productId={product.id} /> : null}

        {/* PRODUK LAINNYA */}
        {rekomendasi.length > 0 ? (
          <View>
            <Text className="text-lg text-onSurface dark:text-[#E3F2FD] font-bold mb-3">{tLainnya}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
            >
              {rekomendasi.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => router.push(`/detail?slug=${item.slug}`)}
                >
                  <GlassCard isDark={isDark} radius={16} style={{ width: 150 }}>
                    <View className="p-2">
                      <View className="w-full h-[120px] bg-white dark:bg-[#0F172A] rounded-[12px] overflow-hidden items-center justify-center">
                        <ImageWithFallback
                          uri={item.image}
                          style={{ width: '100%', height: '100%' }}
                          contentFit="contain"
                          className="bg-white"
                        />
                      </View>
                      <Text className="text-[11px] text-outline dark:text-[#90CAF9] mt-2" numberOfLines={1}>
                        {item.brand}
                      </Text>
                      <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-0.5" numberOfLines={2}>
                        {item.name}
                      </Text>
                      <Text translate={false} className="text-sm font-bold text-primary dark:text-[#90CAF9] mt-1">
                        {`Rp ${item.price.toLocaleString('id-ID')}`}
                      </Text>
                    </View>
                  </GlassCard>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      {/* BOTTOM BAR — Wishlist + Keranjang + Beli */}
            <View
              className="absolute left-0 right-0 bottom-0 bg-white dark:bg-[#1E293B] border-t border-outlineVariant dark:border-[#334155] flex-row items-center gap-2 px-4"
              style={{ paddingBottom: insets.bottom + 10, paddingTop: 10 }}
            >
              {/* Wishlist (Hati) */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={toggleWishlist}
                className="w-12 h-12 rounded-full bg-white dark:bg-[#1E293B] border border-primary items-center justify-center"
              >
                <Ionicons name={saved ? 'heart' : 'heart-outline'} size={22} color="#2196F3" />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => { setCartQty(1); setShowCartSheet(true); }}
                className="flex-1 py-3.5 rounded-full bg-white dark:bg-[#1E293B] border border-primary items-center justify-center flex-row gap-2"
              >
                <MaterialIcons name="shopping-cart" size={18} color="#2196F3" />
                <Text className="text-primary font-bold text-sm">Keranjang</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setBuyQty(1); setShowBuySheet(true); }}
                className="flex-1 py-3.5 rounded-full bg-primary items-center justify-center"
              >
                <Text className="text-white font-bold text-sm">{tBuy}</Text>
              </TouchableOpacity>
            </View>

      {/* ===== BOTTOM SHEET CART ===== */}
      <Modal
        visible={showCartSheet}
        transparent
        animationType="none"
        onRequestClose={closeCartSheet}
      >
        <Pressable className="flex-1 justify-end" onPress={closeCartSheet}>
          <Animated.View
            className="absolute inset-0 bg-black/50"
            style={{ opacity: cartBackdropAnim }}
          />

          <Animated.View
            className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] px-6 pt-3"
            style={{
              paddingBottom: insets.bottom + 16,
              transform: [
                {
                  translateY: cartSheetAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [SHEET_H, 0],
                  }),
                },
              ],
            }}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View className="w-10 h-1 rounded-full bg-slate-300 dark:bg-[#1E293B] self-center mb-4" />

              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD]">Tambah ke Keranjang</Text>
                <TouchableOpacity
                  onPress={closeCartSheet}
                  className="w-9 h-9 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center"
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={20} color={isDark ? "#E3F2FD" : "#1F1B18"} />
                </TouchableOpacity>
              </View>

              {/* Preview Produk di Cart Sheet */}
              <View className="flex-row items-center bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[16px] p-3 mb-4">
                <Image
                  source={{ uri: productImage }}
                  className="w-16 h-16 rounded-[10px] bg-surfaceContainerHighest dark:bg-[#334155]"
                  resizeMode="contain"
                />
                <View className="flex-1 ml-3">
                  <Text className="text-xs text-outline dark:text-[#90CAF9] font-semibold uppercase">{productBrand}</Text>
                  <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-0.5" numberOfLines={1}>
                    {productName}
                  </Text>
                  <Text className="text-sm font-bold text-primary dark:text-[#90CAF9] mt-1">
                    {productPrice}
                  </Text>
                </View>
              </View>

              {/* Warna Terpilih */}
              <View className="mb-4">
                <Text className="text-xs text-outline dark:text-[#E3F2FD] font-medium mb-1.5">Warna: <Text className="font-bold">{selectedColor}</Text></Text>
                <View className="flex-row gap-2">
                  {productColors.map((c) => (
                    <TouchableOpacity
                      key={c.name}
                      onPress={() => setSelectedColor(c.name)}
                      className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${selectedColor === c.name ? 'bg-primary border-primary' : 'bg-surfaceContainerLow dark:bg-[#1E293B] border-outlineVariant dark:border-[#334155]'}`}
                    >
                      <View style={{ backgroundColor: c.hex }} className="w-3.5 h-3.5 rounded-full" />
                      <Text className={`text-xs font-bold ${selectedColor === c.name ? 'text-white' : 'text-onSurface dark:text-[#E3F2FD]'}`}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Jumlah (Qty) */}
              <View className="flex-row items-center justify-between mb-6 bg-surfaceContainerLow dark:bg-[#1E293B] p-3 rounded-[16px]">
                <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">Jumlah</Text>
                <View className="flex-row items-center gap-3">
                  <TouchableOpacity
                    onPress={() => setCartQty(Math.max(1, cartQty - 1))}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#0F172A] items-center justify-center shadow-sm"
                  >
                    <MaterialIcons name="remove" size={16} color={isDark ? '#E3F2FD' : '#1F1B18'} />
                  </TouchableOpacity>
                  <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] w-6 text-center">{cartQty}</Text>
                  <TouchableOpacity
                    onPress={() => setCartQty(cartQty + 1)}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#0F172A] items-center justify-center shadow-sm"
                  >
                    <MaterialIcons name="add" size={16} color={isDark ? '#E3F2FD' : '#1F1B18'} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Tombol Simpan ke Keranjang */}
              <TouchableOpacity
                onPress={handleAddToCart}
                activeOpacity={0.85}
                className="bg-primary rounded-full h-12 items-center justify-center flex-row gap-2 shadow-md"
              >
                <MaterialIcons name="shopping-cart" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-base">Simpan ke Keranjang</Text>
              </TouchableOpacity>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>

      {/* ===== BOTTOM SHEET BUY (DIRECT CHECKOUT) ===== */}
      <Modal
        visible={showBuySheet}
        transparent
        animationType="none"
        onRequestClose={closeBuySheet}
      >
        <Pressable className="flex-1 justify-end" onPress={closeBuySheet}>
          <Animated.View
            className="absolute inset-0 bg-black/50"
            style={{ opacity: buyBackdropAnim }}
          />

          <Animated.View
            className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] px-6 pt-3"
            style={{
              paddingBottom: insets.bottom + 16,
              transform: [
                {
                  translateY: buySheetAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [SHEET_H, 0],
                  }),
                },
              ],
            }}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <View className="w-10 h-1 rounded-full bg-slate-300 dark:bg-[#1E293B] self-center mb-4" />

              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD]">Beli Langsung</Text>
                <TouchableOpacity
                  onPress={closeBuySheet}
                  className="w-9 h-9 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center"
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={20} color={isDark ? "#E3F2FD" : "#1F1B18"} />
                </TouchableOpacity>
              </View>

              {/* Preview Produk */}
              <View className="flex-row items-center bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[16px] p-3 mb-4">
                <Image
                  source={{ uri: productImage }}
                  className="w-16 h-16 rounded-[10px] bg-surfaceContainerHighest dark:bg-[#334155]"
                  resizeMode="contain"
                />
                <View className="flex-1 ml-3">
                  <Text className="text-xs text-outline dark:text-[#90CAF9] font-semibold uppercase">{productBrand}</Text>
                  <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-0.5" numberOfLines={1}>
                    {productName}
                  </Text>
                  <Text className="text-sm font-bold text-primary dark:text-[#90CAF9] mt-1">
                    {productPrice}
                  </Text>
                </View>
              </View>

              {/* Varian Warna */}
              <View className="mb-4">
                <Text className="text-xs text-outline dark:text-[#E3F2FD] font-medium mb-1.5">Warna: <Text className="font-bold">{selectedColor}</Text></Text>
                <View className="flex-row gap-2">
                  {productColors.map((c) => (
                    <TouchableOpacity
                      key={c.name}
                      onPress={() => setSelectedColor(c.name)}
                      className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${selectedColor === c.name ? 'bg-primary border-primary' : 'bg-surfaceContainerLow dark:bg-[#1E293B] border-outlineVariant dark:border-[#334155]'}`}
                    >
                      <View style={{ backgroundColor: c.hex }} className="w-3.5 h-3.5 rounded-full" />
                      <Text className={`text-xs font-bold ${selectedColor === c.name ? 'text-white' : 'text-onSurface dark:text-[#E3F2FD]'}`}>{c.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Varian RAM / ROM (Jika Ada) */}
              {(ramOptions.length > 0 || romOptions.length > 0) && (
                <View className="mb-4">
                  <Text className="text-xs text-outline dark:text-[#E3F2FD] font-medium mb-1.5">Varian: <Text className="font-bold">{[effectiveRam, effectiveRom].filter(Boolean).join(' / ')}</Text></Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {variants
                      .filter((v) => v.RAM !== '-' || v.ROM !== '-')
                      .map((v, i) => {
                        const label = [v.RAM !== '-' ? v.RAM : '', v.ROM !== '-' ? v.ROM : ''].filter(Boolean).join(' / ');
                        const isSelected = selectedVariant?.id_detail_produk === v.id_detail_produk;
                        const habis = v.stok <= 0;
                        return (
                          <TouchableOpacity
                            key={`${v.id_detail_produk ?? i}-${label}`}
                            disabled={habis}
                            onPress={() => {
                              setSelectedRam(v.RAM);
                              setSelectedRom(v.ROM);
                            }}
                            className={`px-4 py-2 rounded-[12px] border ${isSelected ? 'bg-primary border-primary' : 'bg-surfaceContainerLow dark:bg-[#1E293B] border-outlineVariant dark:border-[#334155]'}`}
                            style={habis ? { opacity: 0.4 } : undefined}
                          >
                            <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-onSurface dark:text-[#E3F2FD]'}`}>{label}{habis ? ' (Habis)' : ''}</Text>
                          </TouchableOpacity>
                        );
                      })}
                  </ScrollView>
                </View>
              )}

              {/* Jumlah (Qty) */}
              <View className="flex-row items-center justify-between mb-6 bg-surfaceContainerLow dark:bg-[#1E293B] p-3 rounded-[16px]">
                <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">Jumlah Pembelian</Text>
                <View className="flex-row items-center gap-3">
                  <TouchableOpacity
                    onPress={() => setBuyQty(Math.max(1, buyQty - 1))}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#0F172A] items-center justify-center shadow-sm"
                  >
                    <MaterialIcons name="remove" size={16} color={isDark ? '#E3F2FD' : '#1F1B18'} />
                  </TouchableOpacity>
                  <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] w-6 text-center">{buyQty}</Text>
                  <TouchableOpacity
                    onPress={() => setBuyQty(buyQty + 1)}
                    className="w-8 h-8 rounded-full bg-white dark:bg-[#0F172A] items-center justify-center shadow-sm"
                  >
                    <MaterialIcons name="add" size={16} color={isDark ? '#E3F2FD' : '#1F1B18'} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Tombol Checkout */}
              <TouchableOpacity
                onPress={handleDirectBuy}
                activeOpacity={0.85}
                className="bg-primary rounded-full h-12 items-center justify-center flex-row gap-2 shadow-md"
              >
                <MaterialIcons name="shopping-bag" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-base">Beli Sekarang</Text>
              </TouchableOpacity>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>

    {/* ===== SNACKBAR ===== */}
      {snackbar && (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: insets.bottom + 16,
            opacity: snackAnim,
            transform: [
              {
                translateY: snackAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          <View className="bg-[#1F1B18] rounded-[8px] px-4 py-3 flex-row items-center shadow-md elevation-4">
            <Text className="text-white text-sm flex-1 mr-3">{snackbar.message}</Text>
            {snackbar.undoAction && (
              <TouchableOpacity
                onPress={() => {
                  snackbar.undoAction?.();
                  hideSnackbar();
                }}
                activeOpacity={0.8}
              >
                <Text className="text-[#90CAF9] dark:text-[#E3F2FD] font-bold text-sm">{tUndo}</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
}
