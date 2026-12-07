import { useSyncExternalStore, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Store bahasa global: id <-> en, disimpan di AsyncStorage supaya pilihan
// pengguna tetap terpakai setelah aplikasi ditutup.
let currentLang = 'id'; // 'id' | 'en'
const listeners = new Set();
const translationCache = new Map();
const LANG_STORAGE_KEY = 'verse_language_v1';

// Kamus UI: terjemahan instan tanpa jaringan supaya semua layar berubah
// bersamaan (sinkron). Teks yang belum ada di kamus tetap memakai MyMemory
// sebagai fallback.
// ponytail: kamus manual; pindah ke file i18n terpisah kalau string > 300.
const EN = {
  // Navigasi & status
  'Beranda': 'Home',
  'Riwayat': 'History',
  'Lainnya': 'More',
  'Semua': 'All',
  'Pending': 'Pending',
  'Dikirim': 'Shipped',
  'Selesai': 'Done',
  'Menunggu Bayar': 'Awaiting Payment',
  'Dibayar': 'Paid',
  'Diproses': 'Processing',
  'Sedang Dikirim': 'In Transit',
  'Selesai / Diterima': 'Completed',
  'Dibatalkan': 'Cancelled',
  'Menunggu Review': 'Awaiting Review',
  'barang': 'items',

  // Akun & pengaturan
  'Akun': 'Account',
  'Akun Saya': 'My Account',
  'Edit Profil': 'Edit Profile',
  'Notifikasi': 'Notifications',
  'Pesanan': 'Orders',
  'Riwayat Pesanan': 'Order History',
  'Metode Pembayaran': 'Payment Methods',
  'Preferensi': 'Preferences',
  'Mode Gelap': 'Dark Mode',
  'Bahasa': 'Language',
  'Alamat Pengiriman': 'Shipping Address',
  'Pusat Bantuan': 'Help Center',
  'Hubungi Kami': 'Contact Us',
  'Tentang Aplikasi': 'About',
  'Beri Rating Aplikasi': 'Rate the App',
  'Bagikan Aplikasi': 'Share the App',
  'Mode Pengelola': 'Admin Mode',
  'Buka Dashboard Admin': 'Open Admin Dashboard',
  'Kelola toko': 'Manage store',
  'Username & No. HP': 'Username & Phone',
  'Masuk': 'Sign In',
  'Daftar': 'Sign Up',
  'Keluar': 'Sign Out',
  'Logout': 'Log Out',
  'Halo, Pengunjung!': 'Hello, Guest!',
  'Masuk untuk akses pesanan & fitur lengkap': 'Sign in to access orders & complete features',
  'Pilih Bahasa': 'Choose Language',
  'Indonesia': 'Indonesia',
  'English': 'English',

  // Edit profil
  'Data Akun': 'Account Details',
  'Nomor Telepon': 'Phone Number',
  'Email': 'Email',
  'Tetap': 'Locked',
  'Masukkan username': 'Enter username',
  'Contoh: 081234567890': 'e.g. 081234567890',
  'Pengguna': 'User',
  'Silakan Login': 'Please Sign In',
  'Login untuk mengubah profil akun Anda.': 'Sign in to edit your account profile.',
  'Memuat profil...': 'Loading profile...',
  'Simpan Perubahan': 'Save Changes',
  'Menyimpan...': 'Saving...',
  'Ganti Foto': 'Change Photo',
  'Hapus Foto': 'Remove Photo',
  'Mengunggah...': 'Uploading...',
  'Berhasil': 'Success',
  'Gagal Menyimpan': 'Failed to Save',

  // Wishlist
  'Wishlist': 'Wishlist',
  'Wishlist Kosong': 'Wishlist is Empty',
  'Ketuk ikon hati di halaman detail produk untuk menyimpannya di sini.': 'Tap the heart icon on a product page to save it here.',
  'Ditambahkan ke wishlist': 'Added to wishlist',
  'Dihapus dari wishlist': 'Removed from wishlist',
  'Menambahkan ke wishlist': 'Adding to wishlist',
  'Tersimpan': 'Saved',
  'Cari produk...': 'Search products...',
  'Cari brand atau jenis produk...': 'Search brand or product type...',
  'Pencarian sebelumnya': 'Recent searches',
  'Tidak ditemukan': 'Not found',
  'Produk tersimpan': 'Saved products',
  'Cari di wishlist...': 'Search your wishlist...',
  'Ketuk ikon hati di halaman produk untuk menyimpan barang favoritmu di sini.': 'Tap the heart icon on a product page to save your favourites here.',
  'Belum ada produk': 'No products yet',
  'Tidak ada hasil': 'No results',
  'Coba kata kunci lain atau hapus pencarian.': 'Try another keyword or clear the search.',
  'Hapus Pencarian': 'Clear Search',
  'Lihat Detail': 'View Details',
  'Hapus': 'Remove',
  'Batal': 'Cancel',

  // Riwayat & checkout
  'Belum Ada Pesanan': 'No Orders Yet',
  'Memuat riwayat transaksi...': 'Loading transaction history...',
  'Mulai Belanja': 'Start Shopping',
  'Kode Pesanan': 'Order Code',
  'Total Tagihan': 'Order Total',
  'Pesanan Diterima': 'Order Received',
  'Bayar Sekarang': 'Pay Now',
  'Pesan Sekarang': 'Order Now',
  'Beli Lagi': 'Buy Again',
  'Bayar tunai saat diterima': 'Cash on delivery',
  'Keranjang Belanja': 'Shopping Cart',
  'Checkout Pesanan': 'Checkout',
  'Beli': 'Buy',
  'Tambah ke Keranjang': 'Add to Cart',
  'Daftar Produk': 'Product List',
  'unit': 'units',
  'Metode pembayaran': 'Payment method',
  'Pengiriman': 'Shipping',
  'Alamat': 'Address',
  'Voucher': 'Voucher',
  'Ringkasan Pembayaran': 'Payment Summary',
  'Subtotal Produk': 'Product Subtotal',
  'Biaya Pengiriman': 'Shipping Fee',
  'Biaya Layanan': 'Service Fee',
  'Diskon': 'Discount',
  'Total': 'Total',
  'Pilih Metode Pembayaran': 'Choose Payment Method',

  // Detail produk
  'Detail Produk': 'Product Details',
  'Detail Spek': 'Specifications',
  'Detail informasi akan ditampilkan di sini.': 'Detailed information will appear here.',
  'Garansi Resmi': 'Official Warranty',
  'Gratis Ongkir': 'Free Shipping',
  'Cashback 5%': '5% Cashback',
  'Bisa COD': 'COD Available',
  'Brand': 'Brand',
  'Nama Produk': 'Product Name',
  'Select Color:': 'Select Color:',
  'Bagikan Produk': 'Share Product',

  // Login & daftar
  'Nama atau Username': 'Name or Username',
  'Masukkan Nama atau Username': 'Enter name or username',
  'Masukkan Email': 'Enter email',
  'Masukkan Password': 'Enter password',
  'Masukkan Nomor Seluler': 'Enter mobile number',
  'Nomor Seluler': 'Mobile Number',
  'Password': 'Password',
  'Ketik ulang password baru': 'Re-enter new password',
  'Kirim Kode OTP': 'Send OTP Code',
  'Lanjutkan dengan Google': 'Continue with Google',
  'Email atau Username sudah terdaftar!': 'Email or username is already registered!',
  'Login gagal': 'Login failed',
  'Pendaftaran gagal': 'Registration failed',
  'Semua field wajib diisi': 'All fields are required',
  'Gunakan akun terdaftar atau pastikan data Anda sudah benar sebelum masuk.': 'Use a registered account or make sure your details are correct before signing in.',
  'Keamanan password:': 'Password security:',
  'Minimal 8 karakter + angka': 'At least 8 characters + a number',
  'Simpan Password': 'Save Password',
  'atau': 'or',
  'Lanjut': 'Continue',
  'Masuk...': 'Signing in...',
  'Mendaftar...': 'Signing up...',
  'Email Support': 'Support Email',

  // Artikel, promo, bantuan
  'Artikel': 'Articles',
  'Artikel tidak ditemukan. Kembali ke beranda untuk memilih artikel.': 'Article not found. Go back home to pick an article.',
  'Promo': 'Promo',
  'Promo tidak ditemukan. Kembali ke beranda untuk memilih promo.': 'Promo not found. Go back home to pick a promo.',
  'Baca selengkapnya': 'Read more',
  'Klik untuk membaca detail artikel ini.': 'Tap to read this article.',
  'Gagal memuat artikel dari server': 'Failed to load articles from the server',
  'Gagal terhubung ke server API artikel': 'Could not connect to the article API',
  'Rating Aplikasi': 'App Rating',
  'Ceritakan pengalamanmu (opsional)': 'Tell us about your experience (optional)',
  'Saran atau masukan (opsional)': 'Suggestion or feedback (optional)',
  'Saya Mengerti': 'I Understand',
  'Tips: semua produk bergaransi resmi 1 tahun & bisa dikembalikan 7 hari. Gunakan filter untuk penawaran terbaik.': 'Tip: every product has a 1-year official warranty and a 7-day return window. Use filters to find the best deals.',

  // Metode pembayaran (halaman terpisah)
  'Semua pembayaran diproses aman lewat Midtrans, lalu diverifikasi admin VersePhone.':
    'All payments are processed securely through Midtrans, then verified by the VersePhone admin.',
  'E-Wallet & QRIS': 'E-Wallet & QRIS',
  'Transfer Bank': 'Bank Transfer',
  'Kartu Pembayaran': 'Cards',
  'Pay Later (BNPL)': 'Pay Later (BNPL)',
  'Bayar di Tempat': 'Cash on Delivery',
  'Maksimal Rp 5.000.000': 'Max Rp 5,000,000',
  'Tanpa batas nominal': 'No amount limit',
  'Bayar tunai saat pesanan diterima': 'Pay cash when the order arrives',
  'Batas Rp 5 juta berlaku untuk COD dan e-wallet. Transfer bank, kartu, dan Pay Later tidak dibatasi.':
    'The Rp 5 million limit applies to COD and e-wallets. Bank transfers, cards, and Pay Later are not limited.',
  'Midtrans Payment Gateway (Semua Metode)': 'Midtrans Payment Gateway (All Methods)',
  'QRIS (Gopay, Dana, OVO, ShopeePay)': 'QRIS (GoPay, Dana, OVO, ShopeePay)',
  'GoPay / GoPay Later': 'GoPay / GoPay Later',
  'Transfer Bank BCA (Virtual Account)': 'BCA Bank Transfer (Virtual Account)',
  'Transfer Bank Mandiri (Bill Payment)': 'Mandiri Bank Transfer (Bill Payment)',
  'Transfer Bank BRI (Virtual Account)': 'BRI Bank Transfer (Virtual Account)',
  'Kartu Kredit / Debit Online': 'Credit / Debit Card Online',
  'Kredivo (Bayar Nanti)': 'Kredivo (Pay Later)',
  'Akulaku PayLater': 'Akulaku PayLater',
  'Cicilan tanpa kartu lewat akun Kredivo, verifikasi di aplikasi Kredivo.':
    'Card-free installments through a Kredivo account, verified in the Kredivo app.',
  'Bayar nanti lewat aplikasi Akulaku, limit mengikuti akun Akulaku.':
    'Pay later through the Akulaku app; the limit follows your Akulaku account.',
  'COD (Bayar di Tempat)': 'COD (Cash on Delivery)',
  'Transfer bank, kartu, dan e-wallet dalam satu halaman aman.':
    'Bank transfer, card, and e-wallet on one secure page.',
  'Scan QR dari aplikasi e-wallet apa pun.': 'Scan the QR from any e-wallet app.',
  'Bayar langsung dari aplikasi Gojek.': 'Pay directly from the Gojek app.',
  'Transfer ke nomor VA yang tampil setelah checkout.': 'Transfer to the VA number shown after checkout.',
  'Lewat Mandiri Online atau ATM, cek kode bill.': 'Use Mandiri Online or an ATM, then check the bill code.',
  'Transfer VA BRI dari mobile banking.': 'Transfer to the BRI VA from mobile banking.',
  'Visa, Mastercard, dan JCB.': 'Visa, Mastercard, and JCB.',
  'Bayar tunai ke kurir saat pesanan tiba.': 'Pay cash to the courier when the order arrives.',
  'Midtrans Gateway': 'Midtrans Gateway',
  'Tidak perlu transfer sekarang. Pesanan dibuat dengan status Pending dan admin mengonfirmasi sebelum barang dikirim.':
    'No need to transfer now. The order is created as Pending and the admin confirms it before shipping.',
};

async function readSavedLanguage() {
  try {
    const saved = await AsyncStorage.getItem(LANG_STORAGE_KEY);
    if ((saved === 'id' || saved === 'en') && saved !== currentLang) {
      currentLang = saved;
      emit();
    }
  } catch {
    // Abaikan; tetap memakai default Indonesia.
  }
}

readSavedLanguage();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLanguage() {
  return currentLang;
}

export function setLanguage(lang) {
  const next = lang === 'en' ? 'en' : 'id';
  if (next === currentLang) return;
  currentLang = next;
  emit();
  AsyncStorage.setItem(LANG_STORAGE_KEY, next).catch(() => {});
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage);
}

// Terjemahan dengan urutan: kamus lokal -> cache -> MyMemory (fallback).
export async function translateText(text, targetLang = currentLang) {
  if (!text || typeof text !== 'string' || targetLang === 'id') return text;

  const key = text.trim();
  if (EN[key]) return EN[key];

  const cacheKey = `${targetLang}:${key}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(key)}&langpair=id|${targetLang}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data && data.responseData && data.responseData.translatedText) {
      const translated = data.responseData.translatedText;
      if (!translated.includes('MYMEMORY WARNING')) {
        translationCache.set(cacheKey, translated);
        return translated;
      }
    }
  } catch {
    // Offline / limit: biarkan teks asli.
  }

  return text;
}

// Hook reaktif: teks langsung ikut berubah saat bahasa diganti.
export function useTranslatedText(text) {
  const lang = useLanguage();
  const [translated, setTranslated] = useState(text);

  useEffect(() => {
    if (lang === 'id' || !text || typeof text !== 'string') {
      setTranslated(text);
      return;
    }
    const key = text.trim();
    if (EN[key]) {
      setTranslated(EN[key]);
      return;
    }
    const cacheKey = `${lang}:${key}`;
    if (translationCache.has(cacheKey)) {
      setTranslated(translationCache.get(cacheKey));
      return;
    }

    let isMounted = true;
    translateText(text, lang).then((res) => {
      if (isMounted) setTranslated(res);
    });

    return () => {
      isMounted = false;
    };
  }, [text, lang]);

  return translated;
}

// Komponen helper agar mudah digunakan di JSX: <T>Teks Indonesia</T>
export function T({ children }) {
  const translated = useTranslatedText(children);
  return <>{translated}</>;
}
