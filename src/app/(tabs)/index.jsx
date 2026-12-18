import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, ScrollView, Image, TouchableOpacity, Modal, Pressable, FlatList, useWindowDimensions, Animated } from 'react-native';
import Text from '../../components/Text.jsx';
import TextInput from '../../components/TextInput';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getApiBaseUrl, pesanErrorStatus } from '../../lib/api';
import ImageWithFallback from '../../components/ImageWithFallback';
import RatingStars from '../../components/RatingStars';
import GlassCard from '../../components/GlassCard';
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

// --- SUB-COMPONENT CARD VIDEO (dimatikan: 4 video ~114MB bikin APK berat) ---
/*
function VideoGridCard({ videoSrc, onPress }) {
  const [status, setStatus] = useState('loading');
  const player = useVideoPlayer(videoSrc, (player) => {
    player.loop = true;
    player.muted = true;
    player.play();
  });

  // Jaga video agar tetap berputar terus tanpa berhenti (auto replay jika selesai/pause)
  useEffect(() => {
    player.play();
    const subStatus = player.addListener('statusChange', (s) => {
      setStatus(s.status);
      if (s.status === 'readyToPlay' || s.status === 'paused') {
        player.play();
      }
    });

    const subEnd = player.addListener('playToEnd', () => {
      player.replay();
    });

    return () => {
      subStatus.remove();
      subEnd.remove();
    };
  }, [player]);

  const isBuffering = status === 'loading' || status === 'idle';

  return (
    <TouchableOpacity
      style={{ width: '48.5%' }}
      className="aspect-video bg-surfaceContainerHighest dark:bg-[#334155] rounded-md items-center justify-center relative overflow-hidden"
      onPress={onPress}
      activeOpacity={0.8}
    >
      {isBuffering && <Skeleton className="absolute inset-0 rounded-none z-10" />}

      <VideoView
        style={{ width: '100%', height: '100%' }}
        player={player}
        nativeControls={false}
        contentFit="cover"
      />
      {!isBuffering && (
        <View className="absolute inset-0 items-center justify-center bg-black/20 pointer-events-none" />
      )}
    </TouchableOpacity>
  );
}

// --- POPUP MODAL VIDEO (Suara Aktif / Unmuted) ---
function VideoModalPopup({ videoSrc, onClose }) {
  const player = useVideoPlayer(videoSrc, (player) => {
    player.loop = true;
    player.muted = false;
    player.play();
  });

  return (
    <Modal animationType="fade" transparent={true} visible={true} onRequestClose={onClose}>
      <Pressable
        className="flex-1 bg-black/80 items-center justify-center p-4"
        onPress={onClose}
      >
        <Pressable
          className="w-full max-w-lg aspect-video bg-black rounded-xl overflow-hidden justify-center items-center relative"
          onPress={(e) => e.stopPropagation()}
        >
          <VideoView
            style={{ width: '100%', height: '100%' }}
            player={player}
            allowsFullscreen
            allowsPictureInPicture
            nativeControls={true}
            contentFit="contain"
          />
          <TouchableOpacity
            className="absolute top-3 right-3 p-1.5 rounded-full z-10"
            onPress={onClose}
          >
            <MaterialIcons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// --- CONTAINER VIDEO GRID ---
const VideoGrid = ({ onSelectVideo }) => {
  const videoList = [
    { id: 1, src: require('../../../assets/video/vivo.mp4') },
    { id: 2, src: require('../../../assets/video/samsung.mp4') },
    { id: 3, src: require('../../../assets/video/apple.mp4') },
    { id: 4, src: require('../../../assets/video/xiaomi.mp4') },
  ];

  return (
    <View className="flex">
      <View className="px-3 flex-row flex-wrap justify-center gap-2 z-0 shadow-md bg-slate-300 dark:bg-[#1E293B] py-4">
        {videoList.map((item) => (
          <VideoGridCard
            key={item.id}
            videoSrc={item.src}
            onPress={() => onSelectVideo(item.src)}
          />
        ))}
      </View>
    </View>
  );
};
*/

// --- AUTO BANNER CAROUSEL ---
function AutoBannerCarousel({ data }) {
  const { width, height: screenHeight } = useWindowDimensions();
  const CAROUSEL_HEIGHT = screenHeight * 0.65;
  const flatListRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef(null);

  const count = data.length;
  const loopData = count ? [...data, ...data, ...data] : [];
  const MID_OFFSET = count;

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (!count) return;
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev + 1;
        const absIndex = MID_OFFSET + (next % count);
        flatListRef.current?.scrollToIndex({ index: absIndex, animated: true });
        return next % count;
      });
    }, 10000);
  }, [clearTimer, MID_OFFSET, count]);

  useEffect(() => {
    if (!count) return;
    const t = setTimeout(() => {
      flatListRef.current?.scrollToIndex({ index: MID_OFFSET, animated: false });
    }, 50);
    startTimer();
    return () => {
      clearTimeout(t);
      clearTimer();
    };
  }, [MID_OFFSET, count, clearTimer, startTimer]);

  const onScrollEnd = (e) => {
    if (!count) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const rawIndex = Math.round(offsetX / width);
    const realIndex = rawIndex % count;
    setActiveIndex(realIndex);

    if (rawIndex < count || rawIndex >= count * 2) {
      const targetIndex = count + realIndex;
      flatListRef.current?.scrollToIndex({ index: targetIndex, animated: false });
    }
    startTimer();
  };

  return (
    <View style={{ width, height: CAROUSEL_HEIGHT, marginBottom: 16 }}>
      <FlatList
        ref={flatListRef}
        data={loopData}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={onScrollEnd}
        onScrollBeginDrag={clearTimer}
        renderItem={({ item }) => (
          <View style={{ width, height: CAROUSEL_HEIGHT, justifyContent: 'center', alignItems: 'center' }}>
            <Image
              source={typeof item.image === 'string' ? { uri: item.image } : item.image}
              style={{ width, height: CAROUSEL_HEIGHT }}
              resizeMode="cover"
            />
          </View>
        )}
      />
      <View style={{
        position: 'absolute', bottom: 10,
        flexDirection: 'row', alignSelf: 'center', gap: 6,
      }}>
        {data.map((_, i) => (
          <View
            key={i}
            style={{
              width: activeIndex === i ? 20 : 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: activeIndex === i ? '#fff' : 'rgba(255,255,255,0.5)',
            }}
          />
        ))}
      </View>
    </View>
  );
}

// --- SKELETON SHIMMER (placeholder saat konten masih load) ---
function Skeleton({ className = '' }) {
  const [pulse] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 350, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{ opacity: pulse }}
      className={`bg-slate-200 dark:bg-slate-700 rounded-[8px] ${className}`}
    />
  );
}

// Tampilan error seragam untuk semua bagian di home screen.
// Gaya mengikuti kartu produk (neumorphism x glassmorphism via GlassCard).
function PesanError({ pesan }) {
  const isDarkMode = useThemeMode();
  return (
    <View className="w-full px-4 py-3">
      <GlassCard isDark={isDarkMode} radius={18}>
        <View className="flex-row items-center gap-3 px-4 py-3.5">
          <View
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{ backgroundColor: isDarkMode ? '#3B1E24' : '#FDE8E8' }}
          >
            <MaterialIcons name="cloud-off" size={20} color={isDarkMode ? '#FCA5A5' : '#DC2626'} />
          </View>
          <Text className="flex-1 text-sm text-onSurface dark:text-[#E3F2FD]">{pesan}</Text>
        </View>
      </GlassCard>
    </View>
  );
}

// --- ARTICLE SLIDER COMPONENT ---
function ArticleSlider({ articles, onArticlePress, loading, error }) {
  const isDarkMode = useThemeMode();
  const { width } = useWindowDimensions();
  const CARD_WIDTH = width - 32;
  const tReadMore = useTranslatedText('Baca selengkapnya');

  if (loading) {
    return (
      <View className="px-4 flex-row gap-3">
        {[1, 2].map((i) => (
          <View
            key={i}
            style={{ width: (CARD_WIDTH - 12) / 2 }}
            className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[12px] overflow-hidden pb-4"
          >
            <Skeleton className="w-full h-[200px]" />
            <View className="p-4 gap-2.5">
              <Skeleton className="w-3/4 h-5" />
              <Skeleton className="w-full h-3.5" />
              <Skeleton className="w-2/3 h-3.5" />
              <Skeleton className="w-24 h-4 mt-1" />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (error) {
    return <PesanError pesan={error} />;
  }

  return (
    <FlatList
      horizontal
      data={articles}
      keyExtractor={(item, index) => item.id ? String(item.id) : String(index)}
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + 12}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onArticlePress(item)}
          style={{ width: CARD_WIDTH }}
          className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[12px] overflow-hidden elevation-2 shadow-sm"
        >
          <ImageWithFallback uri={item.image} style={{ width: '100%', height: 200 }} />
          <View className="p-4">
            <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-base mb-1" numberOfLines={2}><T>{item.title}</T></Text>
            <Text className="text-onSurfaceVariant dark:text-[#90CAF9] text-sm" numberOfLines={2}><T>{item.summary}</T></Text>
            <View className="flex-row items-center mt-3">
                          <MaterialIcons name="menu-book" size={14} color={isDarkMode ? "#90CAF9" : "#4F453D"} />
                          <Text className="text-onSurfaceVariant dark:text-[#90CAF9] text-xs ml-1">{tReadMore}</Text>
                        </View>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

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
    // const [selectedVideo, setSelectedVideo] = useState(null); // video home dimatikan

    // Snackbar & Success Popup states (mirip detail screen)
    const [snackbar, setSnackbar] = useState(null);
    const [successPopup, setSuccessPopup] = useState(null);
    const snackAnim = useRef(new Animated.Value(0)).current;
    const popupAnim = useRef(new Animated.Value(0)).current;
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
    const tSearchHistory = useTranslatedText('Pencarian sebelumnya');
    const tClickDetail = useTranslatedText('Klik untuk membaca detail artikel ini.');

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

  // Load cache sementara dari AsyncStorage agar saat refresh/tidak keluar app data langsung tampil tanpa relog/re-fetch terus
  useEffect(() => {
    (async () => {
      try {
        const cachedProducts = await AsyncStorage.getItem('verse_cache_products');
        if (cachedProducts) {
          const parsed = JSON.parse(cachedProducts);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
            setProductsLoading(false);
          }
        }
        const cachedIklan = await AsyncStorage.getItem('verse_cache_iklan');
        if (cachedIklan) {
          const parsed = JSON.parse(cachedIklan);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setIklan(parsed);
            setIklanLoading(false);
          }
        }
        const cachedArticles = await AsyncStorage.getItem('verse_cache_articles');
        if (cachedArticles) {
          const parsed = JSON.parse(cachedArticles);
          if (Array.isArray(parsed) && parsed.length > 0) {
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
      if (products.length === 0) setProductsLoading(true);
      const API_URL = getApiBaseUrl();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(`${API_URL}/api/product`, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await response.json().catch(() => null);

      if (response.ok && Array.isArray(data)) {
        const mappedProducts = data.map((item) => {
          try {
            const rawImage = item?.gambar;
            const API_URL = getApiBaseUrl();
            const image = typeof rawImage === 'string' && rawImage.trim()
              ? (rawImage.startsWith('http') ? rawImage : rawImage.startsWith('/') ? `${API_URL}${rawImage}?v=${Date.now()}` : `data:image/jpeg;base64,${rawImage.trim()}`)
              : null;
            const jenis = item?.jenis || item?.nama || '';
            const slug = jenis.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            return {
              id: item?.id_produk,
              brand: item?.nama || 'Brand',
              name: jenis || 'Product',
              price: parseFloat(item?.harga || 0) * 1000000,
              stock: item?.stok ?? 0,
              image,
              slug,
              rating: Number(item?.rating_average || 0),
              reviewCount: Number(item?.review_count || 0),
            };
          } catch {
            return null;
          }
        }).filter(Boolean);
        setProducts(mappedProducts);
        AsyncStorage.setItem('verse_cache_products', JSON.stringify(mappedProducts)).catch(() => {});
        setProductsError(null);
      } else if (products.length === 0) {
        setProductsError(pesanErrorStatus(response.status));
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      if (products.length === 0) {
        setProductsError(pesanErrorStatus(0));
      }
    } finally {
      setProductsLoading(false);
    }
  }, [products.length]);

  const fetchIklan = useCallback(async () => {
    try {
      if (iklan.length === 0) setIklanLoading(true);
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
        setIklan(mapped);
        AsyncStorage.setItem('verse_cache_iklan', JSON.stringify(mapped)).catch(() => {});
      }
    } catch (_e) {
      // Gagal ambil iklan -> tetap pakai cache
    } finally {
      setIklanLoading(false);
    }
  }, [iklan.length]);

  const fetchArticles = useCallback(async () => {
    try {
      if (articles.length === 0) setArticlesLoading(true);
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
              title: item?.judul_artikel || item?.judul || item?.title,
              summary: item?.ringkasan_artikel || item?.ringkasan || item?.summary || tClickDetail,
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
        setArticles(mappedArticles);
        AsyncStorage.setItem('verse_cache_articles', JSON.stringify(mappedArticles)).catch(() => {});
        setArticlesError(null);
      } else if (articles.length === 0) {
        setArticlesError(pesanErrorStatus(response.status));
      }
    } catch (err) {
      console.error('Error fetching articles:', err);
      if (articles.length === 0) {
        setArticlesError(pesanErrorStatus(0));
      }
    } finally {
      setArticlesLoading(false);
    }
  }, [articles.length, tClickDetail]);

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



  const wishlistIds = new Set(useWishlist().map((w) => w.id));

  const [carouselData, setCarouselData] = useState([]);

  // Slide carousel diambil dari tabel `carousel` (gambar BLOB di-stream lewat
  // /api/carousel/image/[id]). Gambar lokal hanya dipakai kalau API kosong.
  // Mulai dari array kosong supaya slide lama tidak sempat berkedip saat load.
  useEffect(() => {
    let aktif = true;
    const fallback = [
      { id: 1, image: require('../../../assets/thumbnail/xiaomi1.jpg') },
      { id: 2, image: require('../../../assets/thumbnail/samsung1.jpg') },
      { id: 3, image: require('../../../assets/thumbnail/ip1.jpg') },
      { id: 4, image: require('../../../assets/thumbnail/vivo1.jpg') },
      { id: 5, image: require('../../../assets/thumbnail/oppo1.jpg') },
      { id: 6, image: require('../../../assets/thumbnail/iqoo1.jpg') },
      { id: 7, image: require('../../../assets/thumbnail/infinix1.jpg') },
    ];
    (async () => {
      try {
        const API_URL = getApiBaseUrl();
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        const response = await fetch(`${API_URL}/api/carousel`, { signal: controller.signal });
        clearTimeout(timeout);
        const data = await response.json();
        if (!aktif) return;
        if (response.ok && Array.isArray(data) && data.length > 0) {
          setCarouselData(
            data.map((slide, index) => ({
              id: slide.id ?? index,
              image: String(slide.image || '').startsWith('http')
                ? slide.image
                : `${API_URL}${slide.image}`,
            }))
          );
        } else {
          setCarouselData(fallback);
        }
      } catch {
        if (aktif) setCarouselData(fallback);
      }
    })();
    return () => {
      aktif = false;
    };
  }, []);

  const brandList = [
    { id: 1, name: 'Apple', logo: require('../../../assets/brand/iphone.jpg') },
    { id: 2, name: 'Samsung', logo: require('../../../assets/brand/samsung.jpg') },
    { id: 3, name: 'Xiaomi', logo: require('../../../assets/brand/xiaomi.jpg') },
    { id: 4, name: 'Vivo', logo: require('../../../assets/brand/vivo.jpg') },
    { id: 5, name: 'Oppo', logo: require('../../../assets/brand/oppo.jpg') },
    { id: 6, name: 'Realme', logo: require('../../../assets/brand/realme.jpg') },
    { id: 7, name: 'Poco', logo: require('../../../assets/brand/poco.png') },
    { id: 8, name: 'Tecno', logo: require('../../../assets/brand/tecno.jpg') },
    { id: 9, name: 'Infinix', logo: require('../../../assets/brand/infinix.jpg') },
    { id: 10, name: 'Iqoo', logo: require('../../../assets/brand/iqoo.jpg') },

  ];

  // --- TAB PRODUK (geser horizontal, gaya riwayat) ---
  const PRODUCT_TABS = ['Semua', 'Terbaru', 'Terlaris', 'Promo'];
  const filteredProducts = useMemo(() => {
    if (productTab === 'Semua') return products;
    if (products.length === 0) return [];
    if (productTab === 'Terbaru') return [...products].slice(-8).reverse();
    if (productTab === 'Terlaris') return [...products].sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0)).slice(0, 8);
    if (productTab === 'Promo') return [...products].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)).slice(0, 8);
    return products;
  }, [products, productTab]);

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
            backgroundColor: scrollY.interpolate({
              inputRange: [screenHeight * 0.3, screenHeight * 0.5],
              outputRange: isDarkMode ? ['rgba(15,23,42,0)', 'rgba(15,23,42,0.5)'] : ['rgba(10, 37, 64, 0)', 'rgba(10, 37, 64, 0.5)'],
              extrapolate: 'clamp',
            }),
          },
        ]}
      >
        {/* 1. Search Bar */}
        <View
          style={{
            backgroundColor: isDarkMode ? "rgba(144, 202, 249, 0.5)" : "rgba(234,248,244,0.5)",
            borderRadius: 999,
            borderWidth: 1,
            borderColor: isDarkMode ? "rgba(144, 202, 249, 0.4)" : "rgba(255, 255, 255, 1)",
            height: 44,
          }}
          className="flex-1 flex-row items-center px-3"
        >
          <TouchableOpacity onPress={() => handleSearch(searchQuery)} activeOpacity={0.7}>
            <MaterialIcons
              name="search"
              size={20}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          <TextInput
            className="flex-1 ml-2 text-sm text-dark dark:text-white py-0"
            placeholder={tSearch}
            placeholderTextColor="rgba(255, 255, 255, 0.7)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => {
              setShowSearchHistory(true);
            }}
            onSubmitEditing={() => handleSearch(searchQuery)}
            returnKeyType="search"
          />

          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialIcons
                name="close"
                size={18}
                color={isDarkMode ? "#E3F2FD" : "#0D47A1"}
              />
            </TouchableOpacity>
          ) : showSearchHistory ? (
            <TouchableOpacity onPress={() => setShowSearchHistory(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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
          className="w-11 h-11 rounded-full bg-white/60 dark:bg-[#1E293B] border border-white dark:border-[#334155] items-center justify-center relative"
        >
          <MaterialIcons name="notifications" size={22} color={isDarkMode ? "#E3F2FD" : "#ffffff"} />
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
          className="w-11 h-11 rounded-full bg-white/60 dark:bg-[#1E293B] border border-white dark:border-[#334155] items-center justify-center relative"
        >
          <MaterialIcons name="shopping-cart" size={22} color={isDarkMode ? "#E3F2FD" : "#ffffff"} />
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
                  <Animated.ScrollView
                    contentContainerStyle={{ paddingBottom: 40 }}
                    onScroll={Animated.event(
                      [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                      { useNativeDriver: false }
                    )}
                    scrollEventThrottle={16}
                  >
                    {/* AUTO BANNER CAROUSEL */}
                    <AutoBannerCarousel data={carouselData} />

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
                  <Image
                    source={brand.logo}
                    className="w-full h-full"
                    resizeMode="contain"
                  />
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

        <View className="px-4 flex-row flex-wrap justify-between gap-y-4 mt-4 mb-4 z-0">
                          {productsLoading ? (
                            [1, 2, 3, 4].map((i) => (
                              <View key={`skeleton-${i}`} className="bg-surface dark:bg-[#0F172A] border border-outlineVariant dark:border-[#334155] rounded-[12px] overflow-hidden w-[48%]">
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
                            ))
                          ) : filteredProducts.length > 0 ? (
                            filteredProducts.map((product) => {
                              const wishId = `product-${product.id}`;
                              const isWish = wishlistIds.has(wishId);
                              return (
                              <GlassCard
                                key={product.id}
                                isDark={isDarkMode}
                                radius={16}
                                style={{ width: '48%' }}
                              >
                                {/* GAMBAR DI ATAS — contain agar tidak terpotong */}
                                <View className="w-full h-[176px] bg-white dark:bg-[#0F172A] relative overflow-hidden">
                                  <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(`/detail?slug=${product.slug}`)} style={{ width: '100%', height: '100%' }}>
                                    <ImageWithFallback
                                      uri={product.image}
                                      style={{ width: '100%', height: '100%' }}
                                      contentFit="contain"
                                      className="bg-white"
                                    />
                                  </TouchableOpacity>
                                  {/* WISHLIST — chip kaca di atas gambar */}
                                  <TouchableOpacity
                                    onPress={() => {
                                      if (!user) {
                                        alert('Login Diperlukan', 'Silakan login terlebih dahulu sebelum menambahkan produk ke wishlist.', [
                                          { text: 'Batal', style: 'cancel' },
                                          { text: 'Masuk', onPress: () => router.push('/login') },
                                        ]);
                                        return;
                                      }
                                      const item = { id: wishId, slug: product.slug, brand: product.brand, name: product.name, price: `Rp ${product.price.toLocaleString('id-ID')}`, image: product.image };
                                      if (isWish) {
                                        removeFromWishlist(wishId);
                                        showSnackbar(tRemovedWishlist, () => addToWishlist(item));
                                      } else {
                                        addToWishlist(item);
                                        showSnackbar(tAddedWishlist, () => removeFromWishlist(wishId));
                                        showSuccessPopup(tAddedWishlist);
                                      }
                                    }}
                                    activeOpacity={0.8}
                                    className={`absolute top-2 right-2 w-8 h-8 rounded-full items-center justify-center ${isWish ? 'bg-primary' : 'bg-white/70 border border-white'}`}
                                    style={isWish ? undefined : {
                                      shadowColor: '#0D47A1',
                                      shadowOpacity: 0.14,
                                      shadowRadius: 6,
                                      shadowOffset: { width: 0, height: 2 },
                                      elevation: 2,
                                    }}
                                  >
                                    <MaterialIcons name={isWish ? 'favorite' : 'favorite-border'} size={16} color={isWish ? '#FFFFFF' : '#0D47A1'} />
                                  </TouchableOpacity>
                                </View>

                                <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(`/detail?slug=${product.slug}`)} className="px-3 pt-2.5 pb-3" style={{ gap: 3 }}>
                                  <Text className="text-[10px] uppercase tracking-wide text-onSurfaceVariant dark:text-[#90CAF9] font-semibold" numberOfLines={1}>
                                    {product.brand}
                                  </Text>
                                  <Text className="text-onSurface dark:text-[#E3F2FD] font-bold text-[13px] leading-[17px]" numberOfLines={2}>
                                    {product.name}
                                  </Text>
                                  <View className="flex-row items-center" style={{ gap: 4 }}>
                                    <RatingStars value={product.rating} size={11} />
                                    <Text className="text-[10px] text-outline dark:text-[#9CA3AF]" numberOfLines={1}>
                                      {product.reviewCount > 0
                                        ? `${product.rating.toFixed(1)} (${product.reviewCount})`
                                        : <T>Belum ada ulasan</T>}
                                    </Text>
                                  </View>
                                  <Text className="text-primary dark:text-[#90CAF9] font-extrabold text-[15px]">
                                    Rp {product.price.toLocaleString('id-ID')}
                                  </Text>
                                  <Text className="text-[10px] text-outline dark:text-[#9CA3AF]">
                                    <T>Stok</T> {product.stock} <T>unit</T>
                                  </Text>
                                </TouchableOpacity>
                              </GlassCard>
                              );
                            })
                          ) : (
                    <View className="w-full">
                      {productsError ? (
                        <PesanError pesan={productsError} />
                      ) : (
                        <View className="w-full px-4 py-8 items-center">
                          <Text className="text-onSurfaceVariant dark:text-[#90CAF9] text-center">
                            <T>Tidak ada produk tersedia</T>
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>

        {/* ARTIKEL ACCORDION SLIDER (AMBIL DATA DARI ENDPOINT DB) */}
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

      </Animated.ScrollView>

      {/* MODAL POPUP VIDEO (dimatikan)
      {selectedVideo && (
        <VideoModalPopup
          videoSrc={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}
      */}

      {/* SNACKBAR (UNDO WISHLIST) */}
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