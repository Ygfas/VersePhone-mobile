// Satu sumber daftar metode pembayaran: dipakai halaman checkout dan halaman
// "Metode Pembayaran" supaya keduanya tidak pernah berbeda.
// `limit: true` = tunduk aturan maksimal Rp 5 juta (COD & e-wallet).
export const PAYMENT_METHODS = [
  {
    id: 'all',
    name: 'Midtrans Payment Gateway (Semua Metode)',
    icon: 'payment',
    group: 'Midtrans Gateway',
    desc: 'Transfer bank, kartu, dan e-wallet dalam satu halaman aman.',
  },
  {
    id: 'qris',
    name: 'QRIS (Gopay, Dana, OVO, ShopeePay)',
    icon: 'qr-code',
    group: 'E-Wallet & QRIS',
    desc: 'Scan QR dari aplikasi e-wallet apa pun.',
    limit: true,
  },
  {
    id: 'gopay',
    name: 'GoPay / GoPay Later',
    icon: 'account-balance-wallet',
    group: 'E-Wallet & QRIS',
    desc: 'Bayar langsung dari aplikasi Gojek.',
    limit: true,
  },
  {
    id: 'bca',
    name: 'Transfer Bank BCA (Virtual Account)',
    icon: 'account-balance',
    group: 'Transfer Bank',
    desc: 'Transfer ke nomor VA yang tampil setelah checkout.',
  },
  {
    id: 'mandiri',
    name: 'Transfer Bank Mandiri (Bill Payment)',
    icon: 'account-balance',
    group: 'Transfer Bank',
    desc: 'Lewat Mandiri Online atau ATM, cek kode bill.',
  },
  {
    id: 'bri',
    name: 'Transfer Bank BRI (Virtual Account)',
    icon: 'account-balance',
    group: 'Transfer Bank',
    desc: 'Transfer VA BRI dari mobile banking.',
  },
  {
    id: 'credit_card',
    name: 'Kartu Kredit / Debit Online',
    icon: 'credit-card',
    group: 'Kartu Pembayaran',
    desc: 'Visa, Mastercard, dan JCB.',
  },
  {
    id: 'kredivo',
    name: 'Kredivo (Bayar Nanti)',
    icon: 'schedule',
    group: 'Pay Later (BNPL)',
    desc: 'Cicilan tanpa kartu lewat akun Kredivo, verifikasi di aplikasi Kredivo.',
  },
  {
    id: 'akulaku',
    name: 'Akulaku PayLater',
    icon: 'account-balance-wallet',
    group: 'Pay Later (BNPL)',
    desc: 'Bayar nanti lewat aplikasi Akulaku, limit mengikuti akun Akulaku.',
  },
  {
    id: 'cod',
    name: 'COD (Bayar di Tempat)',
    icon: 'local-shipping',
    group: 'Bayar di Tempat',
    desc: 'Bayar tunai ke kurir saat pesanan tiba.',
    limit: true,
    cod: true,
  },
];

export const PAYMENT_GROUPS = [
  'Midtrans Gateway',
  'E-Wallet & QRIS',
  'Transfer Bank',
  'Kartu Pembayaran',
  'Pay Later (BNPL)',
  'Bayar di Tempat',
];
