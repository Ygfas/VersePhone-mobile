import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, ScrollView, Image, TouchableOpacity, Pressable, useWindowDimensions, Animated, FlatList, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import Text from '../../components/Text.jsx';
import TextInput from '../../components/TextInput';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getApiBaseUrl, fetchJson, pesanErrorStatus } from '../../lib/api';
import { petakanProdukApi, petakanBrandApi } from '../../lib/product-map';
import { setCurrentArticle } from '../../store/article-view';
import { setCurrentPromo } from '../../store/promo-view';
import { useThemeMode } from '../../store/theme-store';
import { useTranslatedText, T } from '../../store/language-store';
import { useWishlist, addToWishlist, removeFromWishlist } from '../../store/wishlist';
import { useSearchHistory, addSearchHistory, removeSearchHistory, clearSearchHistory } from '../../store/search-history';
import { useCart } from '../../store/cart';
import { useAuth, getAuthHeaders } from '../../store/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useVerseAlert } from '../../hooks/useVerseAlert';
import Skeleton from '../../components/home/Skeleton';
import PesanError from '../../components/home/PesanError';
import AutoBannerCarousel from '../../components/home/AutoBannerCarousel';
import ArticleSlider from '../../components/home/ArticleSlider';
import ProductCard from '../../components/home/ProductCard';
import VoucherCard from '../../components/home/VoucherCard';

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

const SKELETON_ROWS = [{ id: 'sk-1', __skeleton: true }, { id: 'sk-2', __skeleton: true }, { id: 'sk-3', __skeleton: true }, { id: 'sk-4', __skeleton: true }];

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDarkMode = useThemeMode();
  const { height: screenHeight } = useWindowDimensions();
  const [scrollY] = useState(() => new Animated.Value(0));
  const pillStickyThreshold = screenHeight * 0.75 - (insets.top + 60);
  const { user } = useAuth();
  const { alert } = useVerseAlert();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showSearchHistory, setShowSearchHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchHistory = useSearchHistory();
  const cart = useCart() || [];
  const totalCartQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);

  // Badge lonceng: jumlah notifikasi belum dibaca (sama dengan halaman Notifikasi)
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const loadUnread = async () => {
        if (!user) {
          setUnreadCount(0);
          return;
        }
        try {
          const endpoint =
            String(user.role || '').toLowerCase() === 'admin'
              ? '/api/dashboard/notifications?structured=1'
              : '/api/notifications';
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 12000);
          const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
            headers: getAuthHeaders(),
            signal: controller.signal,
          });
          clearTimeout(timeout);
          const data = await res.json().catch(() => ({}));
          if (alive && res.ok) setUnreadCount(Number(data.unreadCount || 0));
        } catch {
          // biarkan angka terakhir saat offline
        }
      };
      loadUnread();
      return () => {
        alive = false;
      };
    }, [user])
  );
  const [productTab, setProductTab] = useState('Semua');
  const [productCategory, setProductCategory] = useState('Semua');
    // const [selectedVideo, setSelectedVideo] = useState(null); // video home dimatikan

    // Snackbar & Success Popup states (mirip detail screen)
    const [snackbar, setSnackbar] = useState(null);
    const [successPopup, setSuccessPopup] = useState(null);
    const [snackAnim] = useState(() => new Animated.Value(0));
    const [popupAnim] = useState(() => new Animated.Value(0));
    const snackTimer = useRef(null);
    const popupTimer = useRef(null);

    const tRemovedWishlist = useTranslatedText('Dihapus dari wishlist');
    const tAddedWishlist = useTranslatedText('Menambahkan ke wishlist');
    const tUndo = useTranslatedText('Batal');

    const hideSnackbar = useCallback(() => {
      if (snackTimer.current) clearTimeout(snackTimer.current);
      Animated.timing(snackAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
        setSnackbar(null)
      );
    }, [snackAnim]);

    const showSnackbar = useCallback((message, undoAction) => {
      if (snackTimer.current) clearTimeout(snackTimer.current);
      snackAnim.setValue(0);
      setSnackbar({ message, undoAction });
      Animated.timing(snackAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      snackTimer.current = setTimeout(hideSnackbar, 3000);
    }, [snackAnim, hideSnackbar]);

    const showSuccessPopup = useCallback((message) => {
      if (popupTimer.current) clearTimeout(popupTimer.current);
      popupAnim.setValue(0);
      setSuccessPopup({ message });
      Animated.sequence([
        Animated.timing(popupAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.delay(1000),
        Animated.timing(popupAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start(() => setSuccessPopup(null));
    }, [popupAnim]);

    const handleSearch = (q) => {
    const query = (q !== undefined ? q : searchQuery).trim();
    if (!query) return;
    addSearchHistory(query);
    setShowSearchHistory(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

    // Translated strings
    const tSearch = useTranslatedText('Cari produk...');
    const tTips = useTranslatedText('Tips: semua produk bergaransi resmi 1 tahun & bisa dikembalikan 7 hari. Gunakan filter untuk penawaran terbaik.');
    const tBrand = useTranslatedText('Brand');
    const tArticle = useTranslatedText('Artikel');
    // eslint-disable-next-line no-unused-vars
    const tReadMore = useTranslatedText('Baca selengkapnya');

    // eslint-disable-next-line no-unused-vars
    const tProductName = useTranslatedText('Nama Produk');

    // eslint-disable-next-line no-unused-vars
    const tDetailInfo = useTranslatedText('Detail informasi akan ditampilkan di sini.');

    // Manfaat berbelanja (info chips)
    const benefits = [
      { icon: 'local-shipping', label: useTranslatedText('Gratis Ongkir') },
      { icon: 'verified', label: useTranslatedText('Garansi Resmi') },
      { icon: 'savings', label: useTranslatedText('Cashback 5%') },
      { icon: 'payments', label: useTranslatedText('Bisa COD') },
    ];

  // Buka halaman detail promo (seperti halaman artikel)
  const openPromo = (p) => {
    setCurrentPromo(p);
    router.push(`/promo/${p.id}`);
  };

  // --- STATE DATA ARTIKEL / IKLAN / PRODUK DARI DATABASE ENDPOINT ---
  const [articles, setArticles] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState(null);
  const [iklan, setIklan] = useState([]);
  const [iklanLoading, setIklanLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);
  // Penanda jumlah item terakhir: dipakai fetch agar tidak memicu fetch ulang
  // hanya karena state berubah (sebelumnya dependency [products.length] dsb).
  const productsLenRef = useRef(0);
  const iklanLenRef = useRef(0);
  const articlesLenRef = useRef(0);
  const [voucherHome, setVoucherHome] = useState([]);
  const [brandList, setBrandList] = useState([]);

  // Load cache sementara dari AsyncStorage agar saat refresh/tidak keluar app data langsung tampil tanpa relog/re-fetch terus
  useEffect(() => {
    (async () => {
      try {
        const cachedProducts = await AsyncStorage.getItem('verse_cache_products');
        if (cachedProducts) {
          const parsed = JSON.parse(cachedProducts);
          if (Array.isArray(parsed) && parsed.length > 0) {
            productsLenRef.current = parsed.length;
            setProducts(parsed);
            setProductsLoading(false);
          }
        }
        const cachedIklan = await AsyncStorage.getItem('verse_cache_iklan');
        if (cachedIklan) {
          const parsed = JSON.parse(cachedIklan);
          if (Array.isArray(parsed) && parsed.length > 0) {
            iklanLenRef.current = parsed.length;
            setIklan(parsed);
            setIklanLoading(false);
          }
        }
        const cachedArticles = await AsyncStorage.getItem('verse_cache_articles');
        if (cachedArticles) {
          const parsed = JSON.parse(cachedArticles);
          if (Array.isArray(parsed) && parsed.length > 0) {
            articlesLenRef.current = parsed.length;
            setArticles(parsed);
            setArticlesLoading(false);
          }
        }
      } catch (_e) {
        // ignore cache read error
      }
    })();
  }, []);

  // MEMANGGIL ENDPOINT API PRODUK NEXT.JS (deklarasi sebelum useEffect agar tidak violate react-hooks/immutability)
  const fetchProducts = useCallback(async () => {
    try {
      if (productsLenRef.current === 0) setProductsLoading(true);
      const API_URL = getApiBaseUrl();
      const controller = new AbortController();
      const data = await fetchJson(
        `${API_URL}/api/product`,
        { signal: controller.signal },
        12000
      );

      if (Array.isArray(data)) {
        const mappedProducts = petakanProdukApi(data, API_URL);
        productsLenRef.current = mappedProducts.length;
        setProducts(mappedProducts);
        // Panaskan cache gambar lebih dulu supaya semua foto produk muncul
        // bersamaan (tidak satu per satu saat kartu di-scroll).
        ExpoImage.prefetch(
          mappedProducts.slice(0, 12).map((item) => item.image).filter(Boolean),
          'memory-disk'
        ).catch(() => {});
        AsyncStorage.setItem('verse_cache_products', JSON.stringify(mappedProducts)).catch(() => {});
        setProductsError(null);
      } else if (productsLenRef.current === 0) {
        setProductsError(pesanErrorStatus(0));
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      if (productsLenRef.current === 0) {
        setProductsError(pesanErrorStatus(err?.status || 0));
      }
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const fetchIklan = useCallback(async () => {
    try {
      if (iklanLenRef.current === 0) setIklanLoading(true);
      const API_URL = getApiBaseUrl();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(`${API_URL}/api/iklan`, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await response.json().catch(() => null);
      if (response.ok && Array.isArray(data)) {
        const mapped = data.map((item, idx) => {
          const raw = item?.gambar;
          return {
            id: item?.id_iklan ?? idx,
            title: item?.title ?? 'Promo',
            body: item?.text ?? '',
            image: typeof raw === 'string' && raw.startsWith('/') ? `${API_URL}${raw}` : raw ?? null,
          };
        });
        iklanLenRef.current = mapped.length;
        setIklan(mapped);
        mapped.forEach((m) => { if (m.image) Image.prefetch(m.image).catch(() => {}); });
        AsyncStorage.setItem('verse_cache_iklan', JSON.stringify(mapped)).catch(() => {});
      }
    } catch (_e) {
      // Gagal ambil iklan -> tetap pakai cache
    } finally {
      setIklanLoading(false);
    }
  }, []);

  const fetchArticles = useCallback(async () => {
    try {
      if (articlesLenRef.current === 0) setArticlesLoading(true);
      const API_URL = getApiBaseUrl();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(`${API_URL}/api/artikel`, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await response.json().catch(() => null);

      if (response.ok) {
        const mappedArticles = (Array.isArray(data) ? data : []).map((item) => {
          try {
            const rawImage = item?.gambar_artikel || item?.gambar || item?.image;
            const image =
              typeof rawImage === 'string' && rawImage.trim()
                ? /^(https?:\/\/|data:|file:|content:)/i.test(rawImage.trim())
                  ? rawImage.trim()
                  : `${API_URL}${rawImage.trim().startsWith('/') ? '' : '/'}${rawImage.trim()}`
                : null;

            return {
              id: item?.id_artikel || item?.id,
              title: String(item?.judul_artikel || item?.judul || item?.title || 'Artikel').replace(/\s+/g, ' ').trim(),
              summary: String(item?.ringkasan_artikel || item?.ringkasan || item?.summary || '').replace(/\s+/g, ' ').trim(),
              body: item?.isi_artikel || item?.konten || item?.isi || item?.body,
              sumber: item?.sumber_artikel || item?.sumber || item?.source || null,
              image,
            };
          } catch {
            return {
              id: null,
              title: item?.judul_artikel || item?.judul || item?.title || 'Artikel',
              summary: '',
              body: '',
              image: null,
            };
          }
        });
        articlesLenRef.current = mappedArticles.length;
        setArticles(mappedArticles);
        ExpoImage.prefetch(
          mappedArticles.map((item) => item.image).filter(Boolean),
          'memory-disk'
        ).catch(() => {});
        AsyncStorage.setItem('verse_cache_articles', JSON.stringify(mappedArticles)).catch(() => {});
        setArticlesError(null);
      } else if (articlesLenRef.current === 0) {
        setArticlesError(pesanErrorStatus(response.status));
      }
    } catch (err) {
      console.error('Error fetching articles:', err);
      if (articlesLenRef.current === 0) {
        setArticlesError(pesanErrorStatus(0));
      }
    } finally {
      setArticlesLoading(false);
    }
  }, []);

  // Trigger fetch setelah interaksi awal selesai (render cepat, baru load data)
  useEffect(() => {
    const timer = setTimeout(() => { fetchProducts(); }, 100);
    return () => clearTimeout(timer);
  }, [fetchProducts]);
  useEffect(() => {
    const timer = setTimeout(() => { fetchIklan(); }, 150);
    return () => clearTimeout(timer);
  }, [fetchIklan]);
  useEffect(() => {
    const timer = setTimeout(() => { fetchArticles(); }, 50);
    return () => clearTimeout(timer);
  }, [fetchArticles]);

  // Brand + logo diambil dari DB (sinkron dengan produk di web).
  useEffect(() => {
    let aktif = true;
    const API_URL = getApiBaseUrl();
    const controller = new AbortController();
    fetchJson(`${API_URL}/api/brand`, { signal: controller.signal }, 10000)
      .then((data) => {
        if (!aktif || !Array.isArray(data)) return;
        setBrandList(petakanBrandApi(data, API_URL));
      })
      .catch(() => {});
    return () => {
      aktif = false;
      controller.abort();
    };
  }, []);

  // Voucher aktif untuk strip promo di beranda.
  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(`${getApiBaseUrl()}/api/voucher?all=1`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await res.json().catch(() => null);
        if (aktif && res.ok && Array.isArray(data?.items)) setVoucherHome(data.items.slice(0, 6));
      } catch {
        // strip voucher opsional
      }
    })();
    return () => {
      aktif = false;
    };
  }, []);



  const wishlistIds = new Set(useWishlist().map((w) => w.id));

  const [carouselData, setCarouselData] = useState([]);

  // Slide carousel diambil dari tabel `carousel` (gambar BLOB di-stream lewat
  // /api/carousel/image/[id]). Tidak ada gambar lokal — DB satu-satunya sumber.
  useEffect(() => {
    let aktif = true;
    (async () => {
      const simpan = (list) => {
        if (!aktif || !Array.isArray(list) || list.length === 0) return;
        setCarouselData(list);
        list.forEach((s) => { if (s.image) Image.prefetch(s.image).catch(() => {}); });
      };
      try {
        const cached = await AsyncStorage.getItem('verse_cache_carousel');
        if (cached) simpan(JSON.parse(cached));
      } catch (_e) {
        // abaikan cache rusak
      }
      try {
        const API_URL = getApiBaseUrl();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const response = await fetch(`${API_URL}/api/carousel`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await response.json();
        if (!aktif) return;
        if (response.ok && Array.isArray(data) && data.length > 0) {
          const mapped = data.map((slide, index) => ({
            id: slide.id ?? index,
            image: String(slide.image || '').startsWith('http')
              ? slide.image
              : `${API_URL}${slide.image}`,
          }));
          simpan(mapped);
          AsyncStorage.setItem('verse_cache_carousel', JSON.stringify(mapped)).catch(() => {});
        }
      } catch {
        // gagal fetch -> tetap pakai cache
      }
    })();
    return () => {
      aktif = false;
    };
  }, []);

  // --- TAB PRODUK (geser horizontal, gaya riwayat) ---
  const PRODUCT_TABS = ['Semua', 'Terbaru', 'Terlaris', 'Promo'];
  const categoryList = useMemo(() => {
    const seen = new Map();
    for (const p of products) {
      if (p.categorySlug && !seen.has(p.categorySlug)) {
        seen.set(p.categorySlug, p.category || p.categorySlug);
      }
    }
    return Array.from(seen, ([slug, nama]) => ({ slug, nama }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const base = productCategory === 'Semua'
      ? products
      : products.filter((p) => p.categorySlug === productCategory);
    if (productTab === 'Semua') return base;
    if (base.length === 0) return [];
    if (productTab === 'Terbaru') return [...base].slice(-8).reverse();
    if (productTab === 'Terlaris') return [...base].sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0)).slice(0, 8);
    if (productTab === 'Promo') return [...base].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)).slice(0, 8);
    return base;
  }, [products, productTab, productCategory]);

  // Data grid produk: skeleton saat loading, produk terfilter saat siap.
  const gridData = productsLoading ? SKELETON_ROWS : filteredProducts;

  const renderProduct = ({ item }) => {
    if (item.__skeleton) {
      return (
        <View className="bg-surface dark:bg-[#0F172A] border border-outlineVariant dark:border-[#334155] rounded-[12px] overflow-hidden" style={{ width: '48%' }}>
          <View className="w-full h-[180px] bg-white dark:bg-[#1E293B] items-center justify-center">
            <Skeleton className="w-full h-full rounded-none" />
          </View>
          <View className="p-3 gap-2">
            <Skeleton className="w-3/4 h-4" />
            <Skeleton className="w-1/2 h-4" />
            <Skeleton className="w-1/3 h-3" />
            <Skeleton className="w-1/2 h-3" />
          </View>
        </View>
      );
    }
    const wishId = `product-${item.id}`;
    const isWish = wishlistIds.has(wishId);
    return (
      <ProductCard
        product={item}
        isDarkMode={isDarkMode}
        isWish={isWish}
        onOpen={() => router.push(`/detail?slug=${item.slug}`)}
        onToggleWish={() => {
          if (!user) {
            alert('Login Diperlukan', 'Silakan login terlebih dahulu sebelum menambahkan produk ke wishlist.', [
              { text: 'Batal', style: 'cancel' },
              { text: 'Masuk', onPress: () => router.push('/login') },
            ]);
            return;
          }
          const wItem = { id: wishId, slug: item.slug, brand: item.brand, name: item.name, price: `Rp ${item.price.toLocaleString('id-ID')}`, image: item.image };
          if (isWish) {
            removeFromWishlist(wishId);
            showSnackbar(tRemovedWishlist, () => addToWishlist(wItem));
          } else {
            addToWishlist(wItem);
            showSnackbar(tAddedWishlist, () => removeFromWishlist(wishId));
            showSuccessPopup(tAddedWishlist);
          }
        }}
      />
    );
  };
  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A] relative">

      {/* ===== FLOATING HEADER ===== */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 50,
            paddingTop: insets.top + 8,
            paddingBottom: 8,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          },
        ]}
      >
        {/* Latar kaca putih saat di-scroll (header tetap floating) */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: scrollY.interpolate({
                inputRange: [screenHeight * 0.3, screenHeight * 0.5],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
            },
          ]}
        >
          <BlurView
            intensity={Platform.OS === 'ios' ? 40 : 26}
            tint={isDarkMode ? 'dark' : 'light'}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={
              isDarkMode
                ? ['rgba(15,23,42,0.55)', 'rgba(15,23,42,0.72)']
                : ['rgba(255,255,255,0.74)', 'rgba(255,255,255,0.88)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            className="absolute bottom-0 left-0 right-0"
            style={{
              height: StyleSheet.hairlineWidth,
              backgroundColor: isDarkMode ? 'rgba(148,163,184,0.25)' : 'rgba(13,71,161,0.08)',
            }}
          />
        </Animated.View>
        {/* 1. Search Bar */}
        <View
          style={{
            backgroundColor: isDarkMode ? 'rgba(30,41,59,0.55)' : 'rgba(255,255,255,0.78)',
            borderRadius: 999,
            borderWidth: 1,
            borderColor: isDarkMode ? 'rgba(144,202,249,0.35)' : 'rgba(13,71,161,0.10)',
            height: 44,
            shadowColor: isDarkMode ? '#000000' : '#1E4E8C',
            shadowOpacity: isDarkMode ? 0.3 : 0.12,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: isDarkMode ? 0 : 4,
          }}
          className="flex-1 flex-row items-center px-3"
        >
          <TouchableOpacity
            onPress={() => handleSearch(searchQuery)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Cari"
          >
            <MaterialIcons
              name="search"
              size={20}
              color={isDarkMode ? '#E3F2FD' : '#0D47A1'}
            />
          </TouchableOpacity>

          <TextInput
            className="flex-1 ml-2 text-sm text-onSurface dark:text-[#E3F2FD] py-0"
            placeholder={tSearch}
            placeholderTextColor={isDarkMode ? 'rgba(227,242,253,0.6)' : 'rgba(13,71,161,0.55)'}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => {
              setShowSearchHistory(true);
            }}
            onSubmitEditing={() => handleSearch(searchQuery)}
            returnKeyType="search"
          />

          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
            >
              <MaterialIcons
                name="close"
                size={18}
                color={isDarkMode ? "#E3F2FD" : "#0D47A1"}
              />
            </TouchableOpacity>
          ) : showSearchHistory ? (
            <TouchableOpacity
              onPress={() => setShowSearchHistory(false)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Tutup riwayat pencarian"
            >
              <MaterialIcons
                name="close"
                size={18}
                  color={isDarkMode ? "#E3F2FD" : "#0D47A1"}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* 2. Notifikasi */}
        <TouchableOpacity
          onPress={() => {
            setShowSearchHistory(false);
            router.push('/notifikasi');
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Notifikasi"
          className="w-11 h-11 rounded-full bg-white/80 dark:bg-[#1E293B] border border-outlineVariant dark:border-[#334155] items-center justify-center relative"
          style={{
            shadowColor: isDarkMode ? '#000000' : '#1E4E8C',
            shadowOpacity: isDarkMode ? 0.3 : 0.12,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: isDarkMode ? 0 : 4,
          }}
        >
          <MaterialIcons name="notifications" size={22} color={isDarkMode ? "#E3F2FD" : "#0D47A1"} />
          {unreadCount > 0 && (
            <View className="absolute -top-1 -right-2 bg-blue-500 rounded-full min-w-[20px] h-[20px] px-1 items-center justify-center">
              <Text className="text-[10px] font-bold text-white text-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* 3. Keranjang */}
        <TouchableOpacity
          onPress={() => {
            setShowSearchHistory(false);
            router.push('/cart');
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Keranjang"
          className="w-11 h-11 rounded-full bg-white/80 dark:bg-[#1E293B] border border-outlineVariant dark:border-[#334155] items-center justify-center relative"
          style={{
            shadowColor: isDarkMode ? '#000000' : '#1E4E8C',
            shadowOpacity: isDarkMode ? 0.3 : 0.12,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: isDarkMode ? 0 : 4,
          }}
        >
          <MaterialIcons name="shopping-cart" size={22} color={isDarkMode ? "#E3F2FD" : "#0D47A1"} />
          {totalCartQty > 0 && (
            <View className="absolute -top-1 -right-2 bg-blue-500 rounded-full min-w-[20px] h-[20px] px-1 items-center justify-center">
              <Text className="text-[10px] font-bold text-white text-center">
                {totalCartQty}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* PILLS + TIPS ABSOLUTE - hanya muncul saat scroll sampai pill (nempel di bawah header) */}
      <Animated.View
        style={{
          position: 'absolute',
          top: insets.top + 60,
          left: 0,
          right: 0,
          zIndex: 40,
          opacity: scrollY.interpolate({
            inputRange: [pillStickyThreshold - 32, pillStickyThreshold],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              translateY: scrollY.interpolate({
                inputRange: [pillStickyThreshold - 32, pillStickyThreshold],
                outputRange: [-12, 0],
                extrapolate: 'clamp',
              }),
            },
          ],
        }}
      >
        <View className="bg-surface/70 dark:bg-[#0F172A]/70 px-4 py-4 border-b border-outlineVariant dark:border-[#1E293B]">
          <View className="flex-row flex-wrap justify-center gap-2 mb-3">
                      {benefits.map((b) => (
                        <View
                          key={b.label}
                          className="flex-row items-center bg-surfaceContainerLow dark:bg-[#1E293B] rounded-full px-3 py-2"
                        >
                          <MaterialIcons name={b.icon} size={16} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                          <Text className="text-xs text-onSurface dark:text-[#E3F2FD] font-medium ml-1.5">{b.label}</Text>
                        </View>
                      ))}
                    </View>
                    <View className="w-full items-center">
                      <View className="bg-primaryContainer dark:bg-[#1E293B] rounded-[12px] px-4 py-2.5 flex-row items-center max-w-[90%]">
                        <MaterialIcons name="lightbulb" size={16} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                        <Text className="flex-1 text-xs text-onSurface dark:text-[#E3F2FD] ml-2 leading-4 text-center">
                          {tTips}
                        </Text>
                      </View>
                    </View>
        </View>
      </Animated.View>

      {/* SEARCH HISTORY OVERLAY */}
      {showSearchHistory && (
        <>
          <Pressable
            className="absolute inset-0 z-40"
            onPress={() => setShowSearchHistory(false)}
          />
          <View
            className="absolute left-4 right-4 bg-surfaceContainerHigh/80 dark:bg-[#1E293B]/80 rounded-[16px] shadow-md elevation-4 z-50 overflow-hidden"
            style={{ top: insets.top + 64 }}
          >
            {searchHistory.length > 0 ? (
              searchHistory.map((item) => (
                <TouchableOpacity
                  key={item}
                  className="flex-row items-center p-4 border-b border-outlineVariant dark:border-[#334155]"
                  onPress={() => {
                    setSearchQuery(item);
                    handleSearch(item);
                  }}
                  activeOpacity={0.7}
                >
                  <View className="w-9 h-9 rounded-full bg-surfaceContainer/0 dark:bg-[#1E293B]/0 items-center justify-center mr-3">
                    <MaterialIcons name="schedule" size={20} color={isDarkMode ? "#90CAF9" : "#4F453D"} />
                  </View>
                  <Text className="flex-1 text-sm text-dark dark:text-[#E3F2FD]">{item}</Text>
                  <TouchableOpacity
                    onPress={() => removeSearchHistory(item)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <MaterialIcons name="close" size={18} color={isDarkMode ? "#90CAF9" : "#4F453D"} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))
            ) : (
              <View className="p-4 items-center">
                <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9]"><T>Belum ada riwayat pencarian</T></Text>
              </View>
            )}
            {searchHistory.length > 0 && (
              <TouchableOpacity
                className="py-2.5 items-center bg-surfaceContainer/70 dark:bg-[#1E293B]/70"
                onPress={() => clearSearchHistory()}
                activeOpacity={0.7}
              >
                <Text className="text-xs text-primary dark:text-[#90CAF9] font-medium"><T>Hapus Semua Riwayat</T></Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      )}


      {/* MAIN SCROLL CONTENT */}
                  <AnimatedFlatList
                    data={gridData}
                    keyExtractor={(item) => String(item.id)}
                    numColumns={2}
                    columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16 }}
                    renderItem={renderProduct}
                    contentContainerStyle={{ paddingBottom: 40 }}
                    onScroll={Animated.event(
                      [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                      { useNativeDriver: false }
                    )}
                    scrollEventThrottle={16}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={6}
                    maxToRenderPerBatch={8}
                    windowSize={7}
                    removeClippedSubviews
                    ListHeaderComponent={
                      <>
                    {/* AUTO BANNER CAROUSEL */}
                    {carouselData.length > 0 ? (
                      <AutoBannerCarousel data={carouselData} />
                    ) : (
                      <View style={{ height: screenHeight * 0.65, padding: 16 }}>
                        <Skeleton className="w-full h-full rounded-[20px]" />
                      </View>
                    )}

                    {/* FLOW PILLS - posisi normal di bawah carousel, fade saat sampai header */}
                    <Animated.View
                      style={{
                        opacity: scrollY.interpolate({
                          inputRange: [pillStickyThreshold - 32, pillStickyThreshold],
                          outputRange: [1, 0],
                          extrapolate: 'clamp',
                        }),
                      }}
                    >
                      <View className="bg-surface dark:bg-[#0F172A] px-4 py-4 border-b border-outlineVariant dark:border-[#1E293B]">
                        <View className="flex-row flex-wrap justify-center gap-2 mb-3">
                                    {benefits.map((b) => (
                                      <View
                                        key={b.label}
                                        className="flex-row items-center bg-surfaceContainerLow dark:bg-[#1E293B] rounded-full px-3 py-2"
                                      >
                                        <MaterialIcons name={b.icon} size={16} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                                        <Text className="text-xs text-onSurface dark:text-[#E3F2FD] font-medium ml-1.5">{b.label}</Text>
                                      </View>
                                    ))}
                                  </View>
                                  <View className="w-full items-center">
                                    <View className="bg-primaryContainer dark:bg-[#1E293B] rounded-[12px] px-4 py-2.5 flex-row items-center max-w-[90%]">
                                      <MaterialIcons name="lightbulb" size={16} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                                      <Text className="flex-1 text-xs text-onSurface dark:text-[#E3F2FD] ml-2 leading-4 text-center">
                                        {tTips}
                                      </Text>
                                    </View>
                                  </View>
                      </View>
                    </Animated.View>

                    {/* VOUCHER & PROMO — strip dari /api/voucher?all=1 */}
                    {voucherHome.length > 0 && (
                      <View className="mt-4 mb-6">
                        <View className="flex-row items-center justify-between px-4 mb-3">
                          <View className="flex-row items-center gap-2">
                            <MaterialIcons name="local-offer" size={18} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                            <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD]">Voucher & Promo</Text>
                          </View>
                          <TouchableOpacity onPress={() => router.push('/voucher')} activeOpacity={0.8} className="flex-row items-center">
                            <Text className="text-xs font-bold text-primary dark:text-[#90CAF9]">Lihat Semua</Text>
                            <MaterialIcons name="chevron-right" size={16} color={isDarkMode ? '#90CAF9' : '#2196F3'} />
                          </TouchableOpacity>
                        </View>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                        >
                          {voucherHome.map((v) => (
                            <VoucherCard
                              key={v.kode}
                              voucher={v}
                              isDark={isDarkMode}
                              onPress={() => router.push('/voucher')}
                            />
                          ))}
                        </ScrollView>
                      </View>
                    )}

                    {/* VIDEO GRID (dimatikan)
                    <VideoGrid onSelectVideo={(src) => setSelectedVideo(src)} />
                    */}

        {iklanLoading ? (
          <View className="px-4 mb-10 flex-row gap-4 z-0 h-[210px]">
            <Skeleton className="flex-1 h-full rounded-[20px]" />
            <View className="flex-1 gap-4 h-full">
              <Skeleton className="flex-1 rounded-[20px]" />
              <Skeleton className="flex-1 rounded-[20px]" />
            </View>
          </View>
        ) : iklan.length > 0 ? (
          <View className="px-4 mb-10 flex-row gap-4 z-0">
            {iklan[0] ? (
              <TouchableOpacity
                className="flex-1 bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] overflow-hidden shadow-sm elevation-1"
                onPress={() => openPromo(iklan[0])}
              >
                <Image
                  source={{ uri: iklan[0].image }}
                  className="w-full flex-1 object-cover"
                />
                <View className="p-3">
                  <Text className="text-sm font-medium text-onSurface dark:text-[#E3F2FD]">
                    {iklan[0].title}
                  </Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View className="flex-1" />
            )}

            <View className="flex-1 gap-4">
              {iklan[1] ? (
                <TouchableOpacity
                  className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] overflow-hidden shadow-sm elevation-1"
                  onPress={() => openPromo(iklan[1])}
                >
                  <Image
                    source={{ uri: iklan[1].image }}
                    className="w-full h-[80px] object-cover"
                  />
                  <View className="p-3">
                    <Text className="text-sm font-medium text-onSurface dark:text-[#E3F2FD]">
                      {iklan[1].title}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <View className="flex-1 bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px]" />
              )}

              {iklan[2] ? (
                <TouchableOpacity
                  className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] overflow-hidden shadow-sm elevation-1"
                  onPress={() => openPromo(iklan[2])}
                >
                  <Image
                    source={{ uri: iklan[2].image }}
                    className="w-full h-[80px] object-cover"
                  />
                  <View className="p-3">
                    <Text className="text-sm font-medium text-onSurface dark:text-[#E3F2FD]">
                      {iklan[2].title}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <View className="flex-1 bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px]" />
              )}
            </View>
          </View>
        ) : null}

        {/* HOME 3 CONTENT BRAND */}
                <View className="relative h-[120px] bg-surfaceContainerHigh dark:bg-[#1E293B] mb-12 justify-center z-0">
                  <Text className="text-base text-onSurface dark:text-[#E3F2FD] absolute top-3 left-4 font-bold">{tBrand}</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="absolute bottom-2 w-full"
            contentContainerStyle={{ paddingHorizontal: 16, gap: 16 }}
          >
            {brandList.map((brand) => (
              <TouchableOpacity
                key={brand.id}
                onPress={() => router.push(`/search?brand=${encodeURIComponent(brand.name)}`)}
                activeOpacity={0.8}
                className="items-center"
              >
                <View className="w-16 h-16 rounded-full bg-[#FFFF] items-center justify-center p-3 shadow-md elevation-2 mb-1.5">
                  {brand.logo ? (
                    <Image
                      source={{ uri: brand.logo }}
                      className="w-full h-full"
                      resizeMode="contain"
                    />
                  ) : (
                    <Text className="text-base font-black text-onSurface uppercase">
                      {String(brand.name || '').slice(0, 2)}
                    </Text>
                  )}
                </View>
                <Text className="text-xs font-semibold text-onSurface dark:text-[#E3F2FD] text-center">
                  {brand.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* TAB PRODUK — geser kanan-kiri (seperti Riwayat) */}
        <View className="border-b border-outlineVariant dark:border-[#334155] z-0">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}
          >
            {PRODUCT_TABS.map((tab) => {
              const active = productTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setProductTab(tab)}
                  className="items-center justify-center relative px-4 h-[44px]"
                  activeOpacity={0.8}
                >
                  <Text className={`text-sm font-medium ${active ? 'text-primary dark:text-[#90CAF9]' : 'text-onSurfaceVariant dark:text-[#90CAF9]'}`}>
                    <T>{tab}</T>
                  </Text>
                  {active && <View className="absolute bottom-0 w-10 h-[3px] bg-primary rounded-t-full" />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* CHIP KATEGORI — filter produk per kategori */}
        {categoryList.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, gap: 8 }}
          >
            {[{ slug: 'Semua', nama: 'Semua Kategori' }, ...categoryList].map((c) => {
              const active = productCategory === c.slug;
              return (
                <TouchableOpacity
                  key={c.slug}
                  onPress={() => setProductCategory(c.slug)}
                  activeOpacity={0.8}
                  className={`px-3 py-1.5 rounded-full border ${
                    active
                      ? 'bg-primary border-primary'
                      : 'bg-surfaceContainerLow dark:bg-[#1E293B] border-outlineVariant dark:border-[#334155]'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${active ? 'text-onPrimary' : 'text-onSurface dark:text-[#E3F2FD]'}`}>
                    {c.nama}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

                        <View style={{ height: 16 }} />
                      </>
                    }
                    ListEmptyComponent={
                      productsError ? (
                        <PesanError pesan={productsError} />
                      ) : (
                        <View className="w-full px-4 py-8 items-center">
                          <Text className="text-onSurfaceVariant dark:text-[#90CAF9] text-center">
                            <T>Tidak ada produk tersedia</T>
                          </Text>
                        </View>
                      )
                    }
                    ListFooterComponent={
                <View className="mb-10 z-0">
                  <Text className="px-4 mb-3 text-onSurface dark:text-[#E3F2FD] font-bold text-base">{tArticle}</Text>
                  <ArticleSlider
                    articles={articles}
                    loading={articlesLoading}
                    error={articlesError}
                    onArticlePress={(a) => {
                      setCurrentArticle(a);
                      router.push(`/artikel/${a.id ?? 'x'}`);
                    }}
                  />
                </View>

                    }
                  />

      
      {/* SNACKBAR (UNDO WISHLIST) */}
      {snackbar && (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: (insets.bottom || 0) + 180,
            zIndex: 60,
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
            <Text className="text-white text-lg flex-1 mr-3">{snackbar.message}</Text>
            <TouchableOpacity
              onPress={() => {
                snackbar.undoAction?.();
                hideSnackbar();
              }}
              activeOpacity={0.8}
            >
              <Text className="text-[#90CAF9] dark:text-[#E3F2FD] font-bold text-sm">{tUndo}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* SUCCESS POPUP (CENTER) - hanya home screen */}
      {successPopup && (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: 'center',
            alignItems: 'center',
            opacity: popupAnim,
            zIndex: 100,
          }}
        >
          
          <View className="w-[50%] max-w-[220px] bg-white dark:bg-[#1E293B] rounded-3xl p-7 items-center shadow-2xl elevation-10 border border-slate-100 dark:border-slate-700/80">
            {/* Lingkaran Luar (Halo Effect) */}
            <View className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-500/10 items-center justify-center mb-4">
              {/* Lingkaran Dalam Solid */}
              <View className="w-14 h-14 rounded-full bg-emerald-500 items-center justify-center shadow-md shadow-emerald-500/40">
                <MaterialIcons name="check" size={32} color="#FFFFFF" />
              </View>
            </View>

            {/* Judul Status */}
            <Text className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight text-center mb-1.5">
              <T>Berhasil</T>!
            </Text>

            {/* Pesan Utama */}
            <Text className="text-base font-medium text-slate-600 dark:text-slate-300 text-center leading-6">
              {successPopup.message}
            </Text>
          </View>
        </Animated.View>
      )}

    </View>
  );
}