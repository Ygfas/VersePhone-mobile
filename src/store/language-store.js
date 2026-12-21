import { useSyncExternalStore, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { aiTranslate } from '../lib/ai-translate';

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
  'Tambah ke wishlist': 'Add to wishlist',
  'Hapus dari wishlist': 'Remove from wishlist',
  'Tersimpan': 'Saved',
  'Cari produk...': 'Search products...',
  'Cari': 'Search',
  'Tutup riwayat pencarian': 'Close search history',
  'Aplikasi mengalami kendala saat memuat halaman ini.': 'The app ran into a problem loading this page.',
  'Nama brand minimal 2 karakter.': 'Brand name must be at least 2 characters.',
  'Model / tipe produk minimal 2 karakter.': 'Product model/type must be at least 2 characters.',
  'Masukkan harga valid dalam juta (mis. 12.5 untuk Rp 12.500.000).': 'Enter a valid price in millions (e.g. 12.5 for Rp 12,500,000).',
  'Stok harus bilangan bulat 0 atau lebih.': 'Stock must be a whole number of 0 or more.',
  'Pilih kategori produk.': 'Choose a product category.',
  'Tambahkan minimal satu varian.': 'Add at least one variant.',
  'RAM varian tidak valid.': 'Invalid variant RAM.',
  'ROM varian wajib diisi.': 'Variant ROM is required.',
  'Harga varian harus lebih dari 0.': 'Variant price must be greater than 0.',
  'Stok varian harus bilangan bulat 0 atau lebih.': 'Variant stock must be a whole number of 0 or more.',
  'Varian RAM/ROM duplikat.': 'Duplicate RAM/ROM variant.',
  'Stok Habis': 'Out of Stock',
  'Varian ini sedang tidak tersedia.': 'This variant is currently unavailable.',
  ' (Habis)': ' (Out)',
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
  'Gratis': 'Free',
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

  // Audit <T>: string yang dibungkus tapi belum ada di kamus -> MyMemory (lambat).
  'Belum ada riwayat pencarian': 'No recent searches',
  'Hapus Semua Riwayat': 'Clear All History',
  'Belum ada ulasan': 'No reviews yet',
  'Stok': 'Stock',
  'Tidak ada produk tersedia': 'No products available',
  'Gagal memuat produk dari server': 'Failed to load products from the server',
  'Gagal terhubung ke server API produk': 'Could not connect to the product API',
  'Keluar dari akun?': 'Sign out of your account?',
  'Kamu perlu masuk lagi untuk melihat riwayat pesanan dan wishlist.':
    'You will need to sign in again to see your orders and wishlist.',
  'Temukan smartphone impianmu dengan harga terbaik di VersePhone! Unduh sekarang: https://versephone.com/download':
    'Find your dream smartphone at the best price on VersePhone! Download now: https://versephone.com/download',
  'Bagikan VersePhone': 'Share VersePhone',
  'Versi 1.0.0': 'Version 1.0.0',
  'Login untuk melihat pembaruan status pesanan Anda.':
    'Sign in to see updates on your order status.',
  'Buy': 'Buy',
  // Keranjang
  'Login terlebih dahulu untuk menggunakan keranjang belanja.':
    'Sign in first to use your shopping cart.',
  'Pilih Semua': 'Select All',
  'Bersihkan': 'Clear',
  'Total Pembayaran': 'Total Payment',
  'Checkout': 'Checkout',
  'Keranjang Belanja Kosong': 'Your Cart is Empty',
  'Belum ada produk di keranjang belanja Anda.': 'There are no products in your cart yet.',
  'Yuk temukan produk impianmu sekarang!': 'Find your dream product now!',
  'Hapus dari Keranjang?': 'Remove from Cart?',
  'dari keranjang belanja Anda?': 'from your shopping cart?',
  // Terjemahan menyeluruh layar pengguna (otomatis lewat komponen Text).
  'Produk': 'Product',
  'Pembayaran': 'Payment',
  'Tanggal': 'Date',
  'Status': 'Status',
  'Sukses': 'Success',
  'Gagal': 'Failed',
  'Error': 'Error',
  'Disalin': 'Copied',
  'Tutup': 'Close',
  'Buka': 'Open',
  'Kembali': 'Back',
  'Simpan': 'Save',
  'Ganti': 'Change',
  'Warna': 'Color',
  'Warna:': 'Color:',
  'Jumlah': 'Quantity',
  'Model': 'Model',
  'Layar': 'Display',
  'Baterai': 'Battery',
  'Prosesor': 'Processor',
  'Processor': 'Processor',
  'RAM': 'RAM',
  'RAM (GB)': 'RAM (GB)',
  'ROM / Storage': 'ROM / Storage',
  'Sistem Operasi': 'Operating System',
  'Kamera': 'Camera',
  'Kamera Utama': 'Main Camera',
  'Kamera Depan': 'Front Camera',
  'Kamera Belakang': 'Rear Camera',
  'Kategori': 'Category',
  'Handphone': 'Smartphone',
  'Aksesoris': 'Accessories',
  'Alat Elektronik': 'Electronic Devices',
  'Perangkat Seluler Lain': 'Other Mobile Devices',
  'Semua Kategori': 'All Categories',
  'Cari kategori...': 'Search categories...',
  'Gagal memuat kategori.': 'Failed to load categories.',
  'Pengembang': 'Developer',
  'Penyimpanan': 'Storage',
  'Jaringan': 'Network',
  'Utama': 'Main',
  'Rumah': 'Home',
  'Rating & Ulasan': 'Ratings & Reviews',
  'Kalau begitu': 'In that case',
  'Kembali ke Beranda': 'Back to Home',
  'Lihat Toko (User)': 'View Store (User)',
  'Cari...': 'Search...',
  'Masuk ke Akun Anda': 'Sign In to Your Account',
  'Lupa password?': 'Forgot password?',
  'Buat Akun Baru': 'Create New Account',
  'Lengkapi data diri Anda untuk mulai belanja di Versephone.': 'Complete your details to start shopping at Versephone.',
  'Silakan login menggunakan akun yang sudah terdaftar untuk melanjutkan.': 'Sign in with a registered account to continue.',
  'Toko ponsel resmi & bergaransi': 'Official phone store with warranty',
  'Syarat & Ketentuan': 'Terms & Conditions',
  'Kebijakan Privasi': 'Privacy Policy',
  'Anda harus menyetujui syarat & ketentuan.': 'You must agree to the terms & conditions.',
  'Ketentuan: minimal 8 karakter, mengandung angka dan simbol.': 'Requirement: at least 8 characters, with a number and a symbol.',
  'Lupa Password': 'Forgot Password',
  'Kode OTP': 'OTP Code',
  'Masukkan Kode OTP': 'Enter OTP Code',
  'Kirim ulang kode': 'Resend code',
  'Password Baru': 'New Password',
  'Ulangi Password': 'Repeat Password',
  'Buat password baru yang kuat dan mudah Anda ingat.': 'Create a strong new password that is easy to remember.',
  'Masukkan email akun Anda. Kami kirim kode OTP 6 digit ke email tersebut.': 'Enter your account email. We will send a 6-digit OTP code to it.',
  'Kode OTP harus 6 angka.': 'The OTP code must be 6 digits.',
  'Password wajib diisi.': 'Password is required.',
  'Nama atau Username wajib diisi.': 'Name or username is required.',
  'Email wajib diisi.': 'Email is required.',
  'Format email tidak valid.': 'Invalid email format.',
  'Nomor seluler wajib diisi.': 'Mobile number is required.',
  'Format nomor telepon tidak valid.': 'Invalid phone number format.',
  'Password minimal 8 karakter.': 'Password must be at least 8 characters.',
  'Password harus mengandung angka (0-9).': 'Password must contain a number (0-9).',
  'Password minimal 8 karakter dan mengandung angka.': 'Password must be at least 8 characters and contain a number.',
  'Konfirmasi password tidak sama.': 'Passwords do not match.',
  'Gagal memperbarui password.': 'Failed to update password.',
  'Password baru berhasil disimpan. Silakan login.': 'New password saved. Please sign in.',
  'Gagal mengirim kode OTP.': 'Failed to send OTP code.',
  'Server tidak merespons. Coba lagi.': 'The server is not responding. Try again.',
  'Tidak dapat terhubung ke server.': 'Cannot connect to the server.',
  'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.': 'Cannot connect to the server. Check your connection and try again.',
  'Gagal login dengan Google': 'Google sign-in failed',
  'sudah terdaftar': 'already registered',
  'Username': 'Username',
  'Nama Penerima *': 'Recipient Name *',
  'Nomor Telepon *': 'Phone Number *',
  'Detail Alamat Lengkap *': 'Full Address Details *',
  'Label Alamat': 'Address Label',
  'Jadikan alamat utama': 'Set as main address',
  'Tambah Alamat Pertama': 'Add First Address',
  'Tambah Alamat Baru': 'Add New Address',
  'Edit Alamat': 'Edit Address',
  'Hapus Alamat': 'Delete Address',
  'Gunakan Lokasi Saat Ini (GPS)': 'Use Current Location (GPS)',
  'Pilih Titik di Peta (Maps)': 'Pick a Point on the Map (Maps)',
  'Belum Ada Alamat': 'No Address Yet',
  'Tambahkan alamat pengiriman agar checkout lebih cepat dan mudah': 'Add a shipping address to make checkout faster and easier',
  'Mendeteksi Lokasi...': 'Detecting Location...',
  'Gagal menyimpan alamat': 'Failed to save address',
  'Yakin ingin menghapus alamat ini?': 'Delete this address?',
  '05xxxxxxxxx': '05xxxxxxxxx',
  'Nomor telepon': 'Phone number',
  'Pilih Alamat Pengiriman': 'Choose Shipping Address',
  'Ubah Alamat': 'Change Address',
  'Tambah Alamat': 'Add Address',
  'Belum ada alamat tersimpan': 'No saved address',
  'Belum ada alamat pengiriman': 'No shipping address yet',
  'Tambah alamat terlebih dahulu untuk melanjutkan checkout': 'Add an address first to continue checkout',
  'Opsi Pengiriman': 'Shipping Options',
  'Pilih Opsi Pengiriman': 'Choose Shipping Option',
  'Voucher & Promo': 'Voucher & Promo',
  'Diskon Voucher': 'Voucher Discount',
  'Rincian Pembayaran': 'Payment Details',
  'Konfirmasi Pembelian': 'Purchase Confirmation',
  'Ya, Beli': 'Yes, Buy',
  'Checkout Kosong': 'Empty Checkout',
  'Alamat Diperlukan': 'Address Required',
  'Metode Pembayaran Dibatasi': 'Payment Method Limited',
  'Metode Tidak Tersedia': 'Method Not Available',
  'Masih Menunggu Pembayaran': 'Still Awaiting Payment',
  'Menunggu Pembayaran': 'Awaiting Payment',
  'Menunggu Review Admin': 'Awaiting Admin Review',
  'Pembayaran Belum Terverifikasi': 'Payment Not Verified Yet',
  'Pembayaran Berhasil!': 'Payment Successful!',
  'Pesanan COD Dibuat': 'COD Order Created',
  'Pesanan Dibatalkan': 'Order Cancelled',
  'Reguler (JNE / J&T)': 'Regular (JNE / J&T)',
  'Instant (Gojek / Grab)': 'Instant (Gojek / Grab)',
  'Kargo (SiCepat Cargo)': 'Cargo (SiCepat Cargo)',
  'Estimasi tiba 2-3 hari': 'Estimated arrival 2-3 days',
  'Estimasi tiba 4-6 hari': 'Estimated arrival 4-6 days',
  'Tiba dalam 3 jam': 'Arrives in 3 hours',
  'Masukkan kode voucher dari promo': 'Enter the voucher code from the promo',
  'Masukkan kode voucher terlebih dahulu.': 'Enter a voucher code first.',
  'Kode voucher kosong': 'Voucher code is empty',
  'Voucher tidak valid': 'Invalid voucher',
  'Kode voucher tidak bisa dipakai.': 'Voucher code cannot be used.',
  'Gagal memeriksa voucher': 'Failed to check voucher',
  'Gagal Memproses Pembayaran': 'Failed to Process Payment',
  'Gagal terhubung ke server pembayaran Midtrans.': 'Could not connect to the Midtrans payment server.',
  'Server mengembalikan respons yang bukan JSON.': 'The server returned a non-JSON response.',
  'Silakan login terlebih dahulu agar transaksi terhubung ke akun Anda.': 'Please sign in first so the transaction is linked to your account.',
  'Tidak ada produk yang dipilih untuk di-checkout.': 'No products selected for checkout.',
  'Silakan pilih atau tambah alamat pengiriman terlebih dahulu sebelum checkout.': 'Please choose or add a shipping address before checkout.',
  'Bayar tunai saat barang diterima. Status pesanan menunggu konfirmasi admin.': 'Pay cash when the goods arrive. Order status awaits admin confirmation.',
  'Pesanan Anda telah dikonfirmasi dan sedang diproses oleh penjual.': 'Your order has been confirmed and is being processed by the seller.',
  'Pembayaran belum terdeteksi di Midtrans. Selesaikan pembayaran atau kirim bukti transfer.': 'Payment not detected yet in Midtrans. Complete the payment or send proof of transfer.',
  'Pembayaran belum terdeteksi. Selesaikan pembayaran, atau kirim bukti transfer bila sudah membayar.': 'Payment not detected yet. Complete the payment, or send proof of transfer if you have paid.',
  'Pembayaran tidak terdeteksi sampai batas 60 menit. Anda masih bisa mengirim bukti pembayaran untuk direview admin.': 'Payment not detected within the 60-minute limit. You can still send payment proof for admin review.',
  'Bukti pembayaran sudah diterima dan sedang diperiksa admin.': 'Payment proof received and being checked by the admin.',
  'Kirim gambar bukti transfer di halaman Chrome yang terbuka. Setelah itu kembali ke aplikasi dan buka Riwayat Pesanan.': 'Send a screenshot of the transfer proof on the opened Chrome page. Then return to the app and open Order History.',
  'Gagal Membuka Browser': 'Failed to Open Browser',
  'Chrome tidak bisa dibuka.': 'Chrome cannot be opened.',
  'Tidak bisa menghubungi server.': 'Cannot reach the server.',
  'Gagal terhubung ke server.': 'Could not connect to the server.',
  'Gagal Cek Status': 'Failed to Check Status',
  'Unduh Bukti & Resi': 'Download Proof & Receipt',
  'Nomor Resi': 'Tracking Number',
  'Detail Pesanan': 'Order Details',
  'Status Pembayaran': 'Payment Status',
  'Batas Bayar': 'Payment Deadline',
  'Batas bayar lewat': 'Payment deadline passed',
  'Konfirmasi Penerimaan': 'Confirm Receipt',
  'Ya, Sudah Diterima': 'Yes, Received',
  'Apakah Anda yakin barang pesanan ini sudah sampai dan telah Anda terima dengan baik?': 'Are you sure this order has arrived and you received it in good condition?',
  'Pesanan telah berhasil dikonfirmasi selesai!': 'Order confirmed as completed!',
  'Gagal mengonfirmasi pesanan.': 'Failed to confirm the order.',
  'Pembayaran Berhasil': 'Payment Successful',
  'Pembayaran Tidak Bisa Dilanjutkan': 'Payment Cannot Continue',
  'Pembayaran Tidak Terdeteksi': 'Payment Not Detected',
  'Gagal Memeriksa Status': 'Failed to Check Status',
  'Bukti tersimpan': 'Proof saved',
  'Gagal membuat bukti': 'Failed to create proof',
  'File PDF bukti pesanan sudah disimpan ke folder Download.': 'Order proof PDF saved to the Download folder.',
  'Unggah Bukti Pembayaran': 'Upload Payment Proof',
  'Kirim Bukti Pembayaran': 'Send Payment Proof',
  'Buka Halaman Terkait': 'Open Related Page',
  'Anda belum memiliki transaksi pesanan. Mulai belanja produk favorit Anda sekarang!': 'You have no orders yet. Start shopping for your favorite products now!',
  'Anda masih bisa mengirim bukti pembayaran dari kartu pesanan ini untuk direview admin.': 'You can still send payment proof from this order card for admin review.',
  'Batas 60 menit sudah lewat. Silakan kirim bukti pembayaran untuk direview admin.': 'The 60-minute limit has passed. Please send payment proof for admin review.',
  'Pembayaran belum terdeteksi. Sisa waktu 60 menit sejak pesanan dibuat.': 'Payment not detected yet. 60 minutes remaining since the order was created.',
  'Pembayaran berhasil. Pesanan sedang diproses.': 'Payment successful. Your order is being processed.',
  'Bukti pembayaran sudah diterima. Admin akan memverifikasi pesanan Anda.': 'Payment proof received. The admin will verify your order.',
  'Bukti pembayaran sudah terkirim dan sedang menunggu review admin. Status berubah menjadi Diproses setelah disetujui.': 'Payment proof sent and awaiting admin review. Status changes to Processing once approved.',
  'Sudah transfer tapi status belum berubah? Kirim gambar bukti pembayaran agar admin dapat memverifikasi dan mengubah status menjadi Diproses.': 'Already transferred but status has not changed? Send a payment proof so the admin can verify and change the status to Processing.',
  'Kirim gambar bukti transfer di halaman Chrome. Setelah selesai, kembali ke aplikasi untuk memperbarui status.': 'Send a screenshot of the transfer proof on the Chrome page. When done, return to the app to update the status.',
  'Status pesanan:': 'Order status:',
  'dari 5 bintang': 'out of 5 stars',
  '12 bulan distributor': '12-month distributor warranty',
  '3-30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.': '3-30 characters: letters, numbers, dots, underscores, or dashes only.',
  '50 pertanyaan umum siap dijawab': '50 common questions ready to answer',
  '50 pertanyaan umum, 9 kategori': '50 common questions, 9 categories',
  'Ada yang bisa kami bantu?': 'How can we help?',
  'Agar cepat ditangani': 'To get help faster',
  'Bandingkan HP': 'Compare Phones',
  'Bantu kami memperbaiki aplikasi': 'Help us improve the app',
  'Bantuan cepat': 'Quick help',
  'Bayar fleksibel': 'Flexible payment',
  'Bayar tunai saat pesanan diterima. Status menunggu konfirmasi admin — tidak ada batas waktu pembayaran untuk COD.': 'Pay cash when the order arrives. Status awaits admin confirmation — no payment deadline for COD.',
  'Beli Langsung': 'Buy Directly',
  'Beli Sekarang': 'Buy Now',
  'Belum ada notifikasi': 'No notifications yet',
  'Belum ada penilaian': 'No ratings yet',
  'Berhasil ditambahkan ke keranjang': 'Added to cart',
  'Beri rating aplikasi': 'Rate the app',
  'Buka pusat bantuan': 'Open help center',
  'Butuh bantuan lain? Hubungi Kami': 'Need more help? Contact Us',
  'Butuh bantuan?': 'Need help?',
  'Cek Status': 'Check Status',
  'Chat Verse CS': 'Chat Verse CS',
  'Chat Verse CS sekarang': 'Chat Verse CS now',
  'Chat dengan customer service': 'Chat with customer service',
  'Coba Lagi': 'Try Again',
  'Coba lagi': 'Try again',
  'Dari Pusat Bantuan • lihat detail': 'From Help Center • see details',
  'Email dukungan': 'Support email',
  'Email support': 'Support email',
  'Foto dicek admin dulu sebelum tampil ke pembeli lain.': 'Photos are checked by the admin before they appear to other buyers.',
  'Gagal Menghapus': 'Failed to Remove',
  'Gagal Mengunggah': 'Upload Failed',
  'Gagal membuka galeri': 'Failed to open gallery',
  'Gagal memuat notifikasi': 'Failed to load notifications',
  'Gagal menyimpan': 'Failed to save',
  'Gambar tidak tersedia': 'Image not available',
  'Garansi resmi': 'Official warranty',
  'Gunakan Lokasi Ini': 'Use This Location',
  'Hapus Foto Profil?': 'Remove Profile Photo?',
  'Hapus pencarian': 'Clear search',
  'Hubungi tim kami': 'Contact our team',
  'Informasi aplikasi': 'App information',
  'Izin Diperlukan': 'Permission Required',
  'Izin Galeri': 'Gallery Permission',
  'Jadi yang pertama menilai aplikasi ini.': 'Be the first to rate this app.',
  'Jumlah Pembelian': 'Purchase Quantity',
  'Kapasitas RAM': 'RAM Capacity',
  'Kapasitas ROM': 'ROM Capacity',
  'Kenapa belanja di VersePhone': 'Why shop at VersePhone',
  'Keranjang': 'Cart',
  'Kirim cepat': 'Fast delivery',
  'Kirim pesan': 'Send message',
  'Komitmen kami': 'Our commitment',
  'Lacak pesanan dan resi pengiriman': 'Track orders and shipping receipts',
  'Lihat HP 1': 'View Phone 1',
  'Lihat HP 2': 'View Phone 2',
  'Lihat Riwayat Pesanan': 'View Order History',
  'Login Diperlukan': 'Sign In Required',
  'Login terlebih dahulu untuk menyimpan produk ke wishlist Anda.': 'Sign in first to save products to your wishlist.',
  'Lokasi Peta': 'Map Location',
  'Marketplace ponsel': 'Phone marketplace',
  'Memuat detail produk...': 'Loading product details...',
  'Memuat notifikasi...': 'Loading notifications...',
  'Memuat peta...': 'Loading map...',
  'Memuat produk...': 'Loading products...',
  'Memuat...': 'Loading...',
  'Menunggu lokasi...': 'Waiting for location...',
  'Menunggu persetujuan admin': 'Awaiting admin approval',
  'Nomor Telepon Tidak Valid': 'Invalid Phone Number',
  'Online — tanya apa saja, dibalas langsung': 'Online — ask anything, instant replies',
  'Online • balas cepat': 'Online • quick replies',
  'Pembaruan status pesanan Anda akan muncul di sini.': 'Updates on your order status will appear here.',
  'Penilaian pengguna': 'User ratings',
  'Penilaianmu membantu kami merapikan aplikasi.': 'Your rating helps us improve the app.',
  'Pilih Galeri': 'Choose Gallery',
  'Pilih HP': 'Choose Phone',
  'Pilih HP kedua untuk melihat perbandingan spesifikasi berdampingan.': 'Choose a second phone to compare specifications side by side.',
  'Pilih HP pertama untuk dibandingkan': 'Choose the first phone to compare',
  'Pilih Lokasi': 'Choose Location',
  'Pilih Lokasi di Peta': 'Choose Location on Map',
  'Pilih di Peta': 'Pick on Map',
  'Produk Tidak Ditemukan': 'Product Not Found',
  'Produk tersegel': 'Sealed product',
  'Punya produk ini? Bagikan pengalamanmu supaya pembeli lain terbantu.': 'Own this product? Share your experience to help other buyers.',
  'Rating belum dipilih': 'Rating not selected',
  'Reguler 2–4 hari kerja': 'Regular 2–4 business days',
  'Saranmu membantu kami memperbaiki aplikasi': 'Your feedback helps us improve the app',
  'Seberapa puas kamu dengan produk ini?': 'How satisfied are you with this product?',
  'Simpan ke Keranjang': 'Add to Cart',
  'Spesifikasi': 'Specifications',
  'Tanya CS tentang ini': 'Ask CS about this',
  'Tanya Verse CS': 'Ask Verse CS',
  'Tanya langsung, dibalas cepat': 'Ask directly, quick replies',
  'Tentang VersePhone': 'About VersePhone',
  'Terima kasih': 'Thank you',
  'Tidak ada produk yang cocok.': 'No matching products.',
  'Tulis pertanyaanmu...': 'Type your question...',
  'Tutup chat': 'Close chat',
  'Username Tidak Valid': 'Invalid Username',
  'VA, e-wallet, QRIS, COD': 'VA, e-wallet, QRIS, COD',
  'Varian:': 'Variant:',
  'Verse CS': 'Verse CS',
  'Verse CS menjawab pertanyaan umum kapan saja. Untuk urusan akun dan pesanan, tim kami membalas lewat WhatsApp atau email.': 'Verse CS answers common questions anytime. For account and order matters, our team replies via WhatsApp or email.',
  'Verse CS siap membantu soal pesanan, pembayaran, pengiriman, dan garansi. Untuk pertanyaan umum, jawabannya instan — tanpa perlu menunggu.': 'Verse CS is ready to help with orders, payments, shipping, and warranty. Common questions get instant answers — no waiting.',
  'VersePhone adalah marketplace ponsel baru dan bergaransi yang dibuat untuk belanja gadget yang transparan, aman, dan mudah. Setiap unit melewati pemeriksaan tim kami sebelum dikirim, dan kondisi barang selalu dijelaskan apa adanya — jadi kamu tahu persis apa yang kamu beli.': 'VersePhone is a marketplace for new, warrantied phones built for transparent, safe, and easy gadget shopping. Every unit passes our team inspection before shipping, and the condition is always described as-is — so you know exactly what you are buying.',
  'Versi aplikasi': 'App version',
  'WhatsApp CS': 'WhatsApp CS',
  '© 2026 VerseGroup · Dibuat untuk pengguna di Indonesia': '© 2026 VerseGroup · Made for users in Indonesia',
  'Gagal memuat produk.': 'Failed to load products.',
  'Kirim Penilaian': 'Send Rating',
  'Bagaimana pengalamanmu?': 'How was your experience?',
  'Ubah penilaianmu': 'Edit your rating',
  'Masuk untuk Menilai': 'Sign In to Rate',
  'Masuk dulu untuk menilai aplikasi ini.': 'Sign in first to rate this app.',
  'Masuk dulu untuk menulis ulasan produk ini.': 'Sign in first to write a review for this product.',
  'Izin kamera diperlukan.': 'Camera permission is required.',
  'Izin galeri diperlukan.': 'Gallery permission is required.',
  'Gagal membuka pemilih gambar.': 'Failed to open the image picker.',
  'Pilih foto': 'Choose photo',
  'Ganti foto': 'Change photo',
  'Tulis Ulasan': 'Write Review',
  'Tulis ulasan': 'Write review',
  'Ubah Ulasan': 'Edit Review',
  'Ubah ulasan': 'Edit review',
  'Ulasan kamu sudah tersimpan.': 'Your review has been saved.',
  'Gagal menyimpan ulasan.': 'Failed to save your review.',
  'Pilih 1 sampai 5 bintang dulu ya.': 'Pick 1 to 5 stars first.',
  'Ketuk bintang untuk menilai': 'Tap a star to rate',
  'ulasan pembeli': 'buyer reviews',
  'Foto bukti (opsional)': 'Proof photo (optional)',
  'Urutkan': 'Sort',
  'Tutup menu urut': 'Close sort menu',
  'Tutup notifikasi': 'Close notifications',
  'Buka menu navigasi': 'Open navigation menu',
  'Produk & Stok': 'Products & Stock',
  'Pengaturan Toko': 'Store Settings',
  'Keluar dari Akun Admin?': 'Sign out of Admin Account?',
  'Anda perlu masuk kembali untuk mengakses dashboard manajemen toko.': 'You need to sign in again to access the store management dashboard.',
  'Gagal Memuat Data': 'Failed to Load Data',
  'Belum ada penjualan di periode ini': 'No sales in this period',
  'Belum ada produk terjual': 'No products sold',
  '5 Produk Terlaris': 'Top 5 Best-Selling Products',
  'Grafik 5 produk terlaris': 'Top 5 best-selling products chart',
  'Grafik distribusi status transaksi': 'Transaction status distribution chart',
  'Grafik tren pendapatan harian': 'Daily revenue trend chart',
  'Tren Pendapatan': 'Revenue Trend',
  'Status Pesanan': 'Order Status',
  'Distribusi status kosong': 'Empty status distribution',
  'Informasi Utama': 'Main Information',
  'Spesifikasi Perangkat': 'Device Specifications',
  'Iklan Random': 'Random Ads',
  'Carousel Beranda': 'Home Carousel',
  'Laporan & Excel': 'Reports & Excel',
  'Log Aktivitas': 'Activity Log',
  'Review Pembayaran': 'Payment Review',
  'Bahasa Indonesia': 'Indonesian',
  'Pilih': 'Choose',
  'Kirim': 'Send',
  'Lihat': 'View',
  'Ubah': 'Edit',
  'Tambah': 'Add',
  'berhasil dibuat! Silakan login.': 'has been created. Please sign in.',
  'Pembayaran berhasil. Pesanan berstatus': 'Payment successful. Order status:',
  'Kode OTP dikirim ke': 'OTP code sent to',
  'Kode dikirim ke': 'Code sent to',
  '. Berlaku 10 menit.': '. Valid for 10 minutes.',
  'penilaian pengguna': 'user ratings',
  'Server error': 'Server error',
  'COD dan e-wallet maksimal Rp': 'COD and e-wallet are limited to Rp',
  'Total tagihan Rp': 'Order total Rp',
  'pilih transfer bank atau kartu.': 'choose bank transfer or card.',
  'Melebihi batas Rp': 'Exceeds the limit of Rp',
  'dibatasi maksimal Rp': 'is limited to a maximum of Rp',
  'untuk pesanan ini. Pilih transfer bank atau kartu.': 'for this order. Choose bank transfer or card.',
  'Maksimal Rp': 'Maximum Rp',
  'E-wallet (GoPay/QRIS) dinonaktifkan untuk tagihan di atas Rp': 'E-wallet (GoPay/QRIS) is disabled for bills above Rp',
  'Gagal memuat notifikasi (HTTP': 'Failed to load notifications (HTTP',
  'Hasil pencarian untuk "': 'Search results for "',
  'Tidak ada produk yang cocok dengan "': 'No products match "',
  '. Coba cari berdasarkan brand (Samsung, Apple) atau jenis produk.': '. Try searching by brand (Samsung, Apple) or product type.',
  'Tidak ada pesanan dengan status "': 'No orders with status "',
  'Status saat ini:': 'Current status:',
  'Bukti pembayaran menunggu review admin.': 'Payment proof is awaiting admin review.',
  'Stok habis': 'Out of stock',

  // --- Tambahan: potongan kalimat ber-interpolasi + layar user yang terlewat ---
  // Fragmen di bawah dipakai sebagai bagian kalimat (prefix/suffix) sehingga
  // Text menerjemahkannya per potongan, bukan per kalimat utuh.
  'Bayar dalam': 'Pay within',
  'Resi:': 'Tracking No.:',
  'Stok:': 'Stock:',
  'Sumber:': 'Source:',
  'Chat': 'Chat',
  'serta': 'and',
  'Saya setuju dengan': 'I agree to the',
  'Semua Produk': 'All Products',
  'produk': 'products',
  'dipakai — potongan Rp': 'applied — discount Rp',
  'Tandai semua dibaca (': 'Mark all as read (',
  'Apakah Anda yakin ingin melanjutkan pembelian produk ini dengan total':
    'Are you sure you want to continue buying this product with a total of',
  'Cek produk ini di VersePhone:': 'Check out this product on VersePhone:',
  '". Coba cari berdasarkan brand (Samsung, Apple) atau jenis produk.':
    '". Try searching by brand (Samsung, Apple) or product type.',

  // Kekuatan password (signup)
  'Sangat Lemah': 'Very Weak',
  'Lemah': 'Weak',
  'Sedang': 'Medium',
  'Kuat': 'Strong',
  'Sangat Kuat': 'Very Strong',

  // Pesan login dulu
  'Silakan login terlebih dahulu sebelum membeli produk.': 'Please sign in before buying a product.',
  'Silakan login terlebih dahulu sebelum memasukkan produk ke keranjang.': 'Please sign in before adding the product to your cart.',
  'Silakan login terlebih dahulu sebelum menambahkan produk ke wishlist.': 'Please sign in before adding the product to your wishlist.',
  'Gagal terhubung ke server': 'Could not connect to the server',
  'Produk tidak ditemukan': 'Product not found',
  'Pilih HP pertama': 'Choose the first phone',
  'Pilih HP kedua': 'Choose the second phone',
  'Cari brand atau model...': 'Search brand or model...',
  'Status pesanan ini belum lunas. Jika Anda sudah transfer, kirim bukti pembayaran agar admin memverifikasi dan mengubah status menjadi Diproses.':
    'This order is not paid yet. If you have already transferred, send the payment proof so the admin can verify it and change the status to Processing.',

  // Edit profil
  'Profil berhasil diperbarui.': 'Profile updated.',
  'Gagal memperbarui foto profil.': 'Failed to update the profile photo.',
  'Izinkan akses galeri agar foto profil bisa diubah.': 'Allow gallery access so the profile photo can be changed.',
  'Foto profil gagal diunggah.': 'Failed to upload the profile photo.',
  'Tidak bisa membuka galeri.': 'Cannot open the gallery.',
  'Foto profil akan dihapus dan diganti ikon default.': 'The profile photo will be removed and replaced with the default icon.',
  'Foto profil gagal dihapus.': 'Failed to remove the profile photo.',
  'Username 3-30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.':
    'Username must be 3-30 characters: letters, numbers, dots, underscores, or dashes only.',
  'Nomor telepon harus 9-13 digit angka.': 'The phone number must be 9-13 digits.',
  'Izinkan akses galeri untuk melampirkan foto ulasan.': 'Allow gallery access to attach a review photo.',

  // Rating aplikasi
  'Gagal menyimpan penilaian.': 'Failed to save your rating.',
  'Penilaian kamu sudah tersimpan.': 'Your rating has been saved.',

  // Hubungi kami
  'Bantuan VersePhone': 'VersePhone Help',
  'Riwayat & status pesanan': 'Order history & status',
  'Halo Verse CS, saya butuh bantuan.': 'Hi Verse CS, I need help.',
  '· untuk garansi & dokumen': '· for warranty & documents',
  '· balasan tercepat': '· fastest reply',
  'Sertakan nomor pesanan (contoh: TRX-…) supaya riwayat cepat ditemukan.': 'Include the order number (e.g. TRX-…) so the history is easy to find.',
  'Untuk klaim garansi, lampirkan foto unit dan video unboxing.': 'For a warranty claim, attach a photo of the unit and an unboxing video.',
  'Jelaskan kendala sedetail mungkin: kapan muncul, pesan error, dan langkah yang sudah dicoba.': 'Describe the problem in as much detail as possible: when it appears, any error message, and the steps you have tried.',
  'Lapor maksimal 2×24 jam setelah paket diterima untuk unit cacat pabrikan.': 'Report within 2×24 hours of receiving the package for manufacturer defects.',

  // Tentang aplikasi
  'Semua unit baru & original': 'All units are new & original',
  'Kondisi produk dijelaskan apa adanya, tanpa disembunyikan.': 'Product condition is described as-is, nothing hidden.',
  'Garansi resmi distributor untuk setiap unit yang dikirim.': 'Official distributor warranty for every unit shipped.',
  'Pembayaran lewat kanal resmi, status pesanan bisa dilacak.': 'Payments go through official channels, order status is trackable.',
  'Klaim garansi dibantu sampai selesai — maksimal 2×24 jam untuk unit cacat pabrikan.':
    'Warranty claims are handled end to end — up to 2×24 hours for manufacturer defects.',
  'Belanja / Marketplace': 'Shop / Marketplace',
  'Versi 1.0.0 · Toko ponsel resmi & bergaransi': 'Version 1.0.0 · Official phone store with warranty',
  'COD Tersedia': 'COD Available',
  'Detail artikel belum tersedia.': 'Article details are not available yet.',
  'Detail promo ini akan segera hadir. Nantikan terus update dari kami!': 'This promo is coming soon. Stay tuned for our updates!',

  // Pusat bantuan & chat
  'Belum ada jawaban untuk “': 'No answer yet for "',
  'pertanyaan siap dijawab — atau chat langsung dengan Verse CS': 'questions ready to answer — or chat directly with Verse CS',
  'Halo Kak! Aku Verse CS 👋 Ada yang bisa aku bantu soal pesanan, pembayaran, pengiriman, atau garansi?':
    'Hi there! I am Verse CS 👋 Can I help you with orders, payments, shipping, or warranty?',
  'Lacak pesanan saya': 'Track my order',
  'Klaim garansi': 'Warranty claim',
  'Cara pesan HP': 'How to order a phone',
  'Terima kasih telah berbelanja.': 'Thank you for shopping.',
  'Garansi & Retur': 'Warranty & Returns',
  'Promo & Harga': 'Promo & Pricing',
  'Layanan': 'Services',
  'Aplikasi': 'App',

  // Alamat & peta
  'Gagal menyinkronkan alamat.': 'Failed to sync address.',
  'Gagal menyimpan alamat.': 'Failed to save address.',
  'Izin lokasi ditolak.': 'Location permission denied.',
  'Nama lengkap penerima': 'Recipient full name',
  'Nama penerima': 'Recipient name',
  'Alamat lengkap pengiriman': 'Full shipping address',
  'Gagal Mendeteksi Lokasi': 'Failed to Detect Location',
  'Lokasi tidak dapat dideteksi.': 'Location could not be detected.',
  'Jalan, RT/RW, Kelurahan, Kecamatan, Kota, Provinsi, Kode Pos':
    'Street, RT/RW, Village, District, City, Province, Postal Code',
  'Kantor': 'Office',
  'Lokasi GPS': 'GPS Location',
  'Lokasi GPS Saat Ini': 'Current GPS Location',
  'Lokasi Manual': 'Manual Location',
  'Masukkan alamat secara manual': 'Enter the address manually',
  'Izin lokasi ditolak': 'Location permission denied',
  'Lokasi Peta (GPS/Manual)': 'Map Location (GPS/Manual)',
  'Gagal memuat peta. Coba lagi atau gunakan GPS otomatis.':
    'Failed to load the map. Try again or use automatic GPS.',
  'Geser peta untuk memilih lokasi. Titik merah = lokasi terpilih.':
    'Move the map to pick a location. The red pin = selected location.',

  // Pembayaran & label metode
  'Tidak tercatat': 'Not recorded',
  'Server mengembalikan respons yang tidak valid.': 'The server returned an invalid response.',
  'URL pembayaran tidak tersedia.': 'The payment URL is not available.',
  'Server tidak merespons. Periksa koneksi lalu coba lagi.': 'The server is not responding. Check your connection and try again.',
  'QRIS / E-Wallet': 'QRIS / E-Wallet',
  'Transfer BCA': 'BCA Transfer',
  'Transfer Mandiri': 'Mandiri Transfer',
  'Transfer BRI': 'BRI Transfer',
  'Kartu Kredit/Debit': 'Credit/Debit Card',
  'Kredivo (Pay Later)': 'Kredivo (Pay Later)',
  'Input Admin': 'Admin Input',
  'Cari kendala atau pertanyaan...': 'Search a problem or question...',
  'Tidak dapat terhubung ke server VersePhone. Pastikan backend Next.js berjalan dan perangkat berada di jaringan yang sama.':
    'Cannot connect to the VersePhone server. Make sure the Next.js backend is running and the device is on the same network.',
  'Permintaan gagal diproses.': 'The request could not be processed.',
  'Maaf ya Kak, aku belum bisa menjawab itu dengan pasti. Coba cek menu Akun > Pusat Bantuan, atau hubungi CS kami di WhatsApp +62 823-3064-5822 supaya dibantu langsung.':
    'Sorry, I cannot answer that with certainty yet. Check Account > Help Center, or contact our CS on WhatsApp +62 823-3064-5822 for direct help.',
  'Waduh, chat sedang ramai banget. Coba kirim lagi sebentar lagi ya Kak, atau buka Pusat Bantuan di menu Akun.':
    'The chat is very busy right now. Please try sending again in a moment, or open the Help Center in the Account menu.',

  'Login terlebih dahulu untuk menggunakan fitur ini.': 'Sign in first to use this feature.',
  'Login terlebih dahulu untuk melihat riwayat pesanan.': 'Sign in first to view your order history.',
  'Login terlebih dahulu untuk mengelola alamat pengiriman.': 'Sign in first to manage your shipping addresses.',
  'Login terlebih dahulu untuk melanjutkan checkout.': 'Sign in first to continue checkout.',
  'Login terlebih dahulu untuk memilih lokasi di peta.': 'Sign in first to pick a location on the map.',
  'Hapus Penilaian': 'Delete Rating',
  'Penilaian dan komentar kamu untuk aplikasi ini akan dihapus.': 'Your rating and comment for this app will be removed.',
  'Gagal menghapus penilaian.': 'Failed to delete rating.',
  'Penilaian kamu sudah dihapus.': 'Your rating has been deleted.',
  'Gagal menghapus': 'Failed to delete',
  'Hapus Ulasan': 'Delete Review',
  'Ulasan dan foto kamu untuk produk ini akan dihapus permanen.': 'Your review and photo for this product will be permanently deleted.',
  'Gagal menghapus ulasan.': 'Failed to delete review.',
  'Ulasan dihapus': 'Review deleted',
  'Ulasan kamu sudah dihapus.': 'Your review has been deleted.',
  'Permintaan gagal. Coba lagi.': 'Request failed. Please try again.',
  'Permintaan tidak valid.': 'Invalid request.',
  'Sesi berakhir. Silakan login ulang.': 'Session expired. Please sign in again.',
  'Data tidak ditemukan.': 'Data not found.',
  'Server sedang bermasalah. Coba lagi nanti.': 'The server is having problems. Please try again later.',
  'Lihat Voucher': 'View Vouchers',
  'Min. belanja': 'Min. spend',
  'Maks. potongan': 'Max. discount',
  'Sekali per hari': 'Once per day',
  'Sisa': 'Remaining',
  'pemakaian': 'uses',
  'Berlaku s/d': 'Valid until',
  'Potongan': 'Discount',
  'Harian': 'Daily',
  'Salin': 'Copy',
  'Pakai di Checkout': 'Use at Checkout',
  'Salin kode, lalu tempel di halaman checkout sebelum membayar.': 'Copy the code, then paste it on the checkout page before paying.',
  'Belum ada voucher aktif sekarang.': 'There are no active vouchers right now.',
  'Cek lagi nanti atau lihat promo di beranda.': 'Check again later or see promos on the home page.',
  'Deskripsi Produk': 'Product Description',
  'Produk Lainnya': 'More Products',
  'Lihat Semua': 'See All',
  'Tanpa minimum belanja': 'No minimum spend',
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
  return useSyncExternalStore(subscribe, getLanguage, getLanguage);
}

// --- Terjemahan otomatis -------------------------------------------------
// Urutan: kamus lokal (instan) -> cache -> MyMemory (jaringan).
// Teks dari database (nama produk, judul/isi notifikasi, artikel) tidak ada
// di kamus, jadi diterjemahkan lewat MyMemory lalu di-cache per sesi.
// ponytail: kuota MyMemory gratis terbatas; kalau butuh produksi, ganti ke
// penyedia berbayar atau simpan hasil terjemahan di DB.
const MAX_CHUNK = 250; // batas aman satu request MyMemory (~500 byte)
const MAX_TOTAL = 1200; // di atas ini biarkan teks asli (artikel panjang)
const pending = new Map();
const failed = new Set();
// Nilai kamus (sudah bahasa Inggris) tidak perlu dikirim ulang ke jaringan.
const EN_VALUES = new Set(Object.values(EN).map((v) => String(v).trim()));

function normalizeKey(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

// Lewati teks yang tidak perlu diterjemahkan: harga, URL, email, kode.
function shouldTranslate(text) {
  const key = normalizeKey(text);
  if (key.length < 2 || !/[A-Za-z]{3}/.test(key)) return false;
  if (EN_VALUES.has(key)) return false;
  if (/^(https?:\/\/|www\.|mailto:)/i.test(key)) return false;
  if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(key)) return false;
  if (/^rp\s?[\d.,]+$/i.test(key)) return false;
  // Username / kode / nomor model satu kata (mis. "budi_88", "S24"): jangan
  // dikirim ke penerjemah, hasilnya pasti sama.
  if (!/\s/.test(key) && /[_\d]/.test(key)) return false;
  return true;
}

// Satu antrean global supaya MyMemory tidak dibanjiri request bersamaan.
let netQueue = Promise.resolve();
function queuedFetch(url) {
  const run = netQueue.then(() => fetch(url));
  netQueue = run.catch(() => {});
  return run;
}

function splitChunks(text) {
  if (text.length <= MAX_CHUNK) return [text];
  const parts = [];
  let rest = text;
  while (rest.length > MAX_CHUNK) {
    let cut = rest.lastIndexOf('. ', MAX_CHUNK);
    if (cut < 60) cut = rest.lastIndexOf(' ', MAX_CHUNK);
    if (cut < 60) cut = MAX_CHUNK - 1;
    parts.push(rest.slice(0, cut + 1));
    rest = rest.slice(cut + 1);
  }
  if (rest) parts.push(rest);
  return parts;
}

async function translateChunk(chunk, lang) {
  const key = normalizeKey(chunk);
  if (!key) return chunk;
  const cacheKey = `${lang}:${key}`;
  if (translationCache.has(cacheKey)) return translationCache.get(cacheKey);
  if (failed.has(cacheKey)) return chunk;
  if (pending.has(cacheKey)) return pending.get(cacheKey);

  const job = (async () => {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        key
      )}&langpair=id|${lang}`;
      const res = await queuedFetch(url);
      const data = await res.json();
      const out = data?.responseData?.translatedText;
      if (typeof out === 'string' && out.trim() && !out.includes('MYMEMORY WARNING')) {
        translationCache.set(cacheKey, out);
        return out;
      }
      // Balasan valid tapi tidak bisa dipakai (kuota habis) — jangan ulangi.
      failed.add(cacheKey);
    } catch {
      // Offline / jaringan bermasalah: coba lagi saat komponen berikutnya.
    }
    return chunk;
  })();

  pending.set(cacheKey, job);
  try {
    return await job;
  } finally {
    pending.delete(cacheKey);
  }
}

// Terjemahkan potongan sambil mempertahankan spasi di tepinya, supaya hasil
// gabungan potongan tidak menempel tanpa spasi.
async function translateChunkKeepSpace(chunk, lang) {
  const m = chunk.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m || !m[2]) return chunk;
  const out = await translateChunk(m[2], lang);
  return `${m[1]}${out}${m[3]}`;
}

export async function translateText(text, targetLang = currentLang) {
  if (!text || typeof text !== 'string' || targetLang === 'id') return text;

  const key = normalizeKey(text);
  if (EN[key]) return EN[key];
  if (!shouldTranslate(text) || key.length > MAX_TOTAL) return text;

  const chunks = splitChunks(text);
  if (chunks.length === 1) return translateChunkKeepSpace(text, targetLang);

  const out = await Promise.all(chunks.map((c) => translateChunkKeepSpace(c, targetLang)));
  return out.join('');
}

// Terjemahan sinkron dari kamus + cache (tanpa jaringan). Dipakai komponen
// Text, placeholder, dan dialog supaya semua teks ikut bahasa aktif.
export function tr(text) {
  if (currentLang === 'id' || typeof text !== 'string') return text;
  const match = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return text;
  const [, lead, core, trail] = match;
  // Teks JSX multi-baris punya newline + indentasi; kamus memakai spasi tunggal.
  const key = core.replace(/\s+/g, ' ').trim();
  if (!key) return text;
  // Sudah bahasa Inggris (nilai kamus) — jangan sampai diterjemah ulang atau
  // tertimpa cache lama (mis. "Sign Out" -> "Sign").
  if (EN_VALUES.has(key)) return text;
  const out = EN[key] || translationCache.get(`${currentLang}:${key}`);
  return out ? `${lead}${out}${trail}` : text;
}

// Hook reaktif: teks langsung ikut berubah saat bahasa diganti. Kamus/cache
// tampil seketika, teks lain (termasuk data DB) menyusul lewat jaringan.
export function useTranslatedText(text) {
  const lang = useLanguage();
  const [asyncResult, setAsyncResult] = useState({ key: null, value: null });

  const isText = typeof text === 'string' && text.length > 0;
  const pendingKey = isText ? `${lang}:${normalizeKey(text)}` : null;
  const syncValue = lang === 'id' || !isText ? text : tr(text);

  useEffect(() => {
    if (lang === 'id' || !isText) return;
    if (tr(text) !== text) return; // kamus / cache sudah menangani

    let alive = true;
    translateText(text, lang).then((res) => {
      if (!alive || typeof res !== 'string' || res === text) return;
      setAsyncResult({ key: pendingKey, value: res });
    });

    return () => {
      alive = false;
    };
  }, [text, lang, isText, pendingKey]);

  if (asyncResult.key !== null && asyncResult.key === pendingKey) return asyncResult.value;
  return syncValue;
}

// Komponen helper agar mudah digunakan di JSX: <T>Teks Indonesia</T>
export function T({ children }) {
  const translated = useTranslatedText(children);
  return <>{translated}</>;
}

// Teks panjang dari DB (isi artikel/promo): terjemahan lewat Gemini sekali,
// lalu di-cache. MyMemory tidak dipakai karena batas kuota + mutu paragraf.
// Selama hasil belum ada, teks asli tetap tampil (tidak berkedip kosong).
export function useAiTranslatedText(text) {
  const lang = useLanguage();
  const [result, setResult] = useState({ key: null, value: null });
  const isText = typeof text === 'string' && text.trim().length > 0;
  const key = isText && lang !== 'id' ? `${lang}:${text}` : null;

  useEffect(() => {
    if (!key) return;
    let alive = true;
    aiTranslate(text, lang).then((res) => {
      if (alive && typeof res === 'string' && res.trim()) setResult({ key, value: res });
    });
    return () => {
      alive = false;
    };
  }, [key, text, lang]);

  if (!isText || lang === 'id') return text;
  return result.key === key ? result.value : text;
}
