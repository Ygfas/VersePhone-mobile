import React from 'react';
import { View, ScrollView, TouchableOpacity, Image } from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { openSupportChat } from '../lib/support-chat-store';

const FITUR = [
  { icon: 'verified', title: 'Produk tersegel', text: 'Semua unit baru & original' },
  { icon: 'workspace-premium', title: 'Garansi resmi', text: '12 bulan distributor' },
  { icon: 'local-shipping', title: 'Kirim cepat', text: 'Reguler 2–4 hari kerja' },
  { icon: 'account-balance-wallet', title: 'Bayar fleksibel', text: 'VA, e-wallet, QRIS, COD' },
];

const KOMITMEN = [
  'Kondisi produk dijelaskan apa adanya, tanpa disembunyikan.',
  'Garansi resmi distributor untuk setiap unit yang dikirim.',
  'Pembayaran lewat kanal resmi, status pesanan bisa dilacak.',
  'Klaim garansi dibantu sampai selesai — maksimal 2×24 jam untuk unit cacat pabrikan.',
];

const INFO = [
  { label: 'Versi aplikasi', value: '1.0.0' },
  { label: 'Pengembang', value: 'VerseGroup' },
  { label: 'Kategori', value: 'Belanja / Marketplace' },
  { label: 'Email dukungan', value: 'versephonevp.com' },
];

function Aksi({ isDark, icon, title, text, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} className="flex-row items-center px-4 py-3.5">
      <View className="w-10 h-10 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center">
        <MaterialIcons name={icon} size={20} color={isDark ? '#90CAF9' : '#0D47A1'} />
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">{title}</Text>
        <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-0.5">{text}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color={isDark ? '#64748B' : '#80756C'} />
    </TouchableOpacity>
  );
}

export default function TentangAplikasiScreen() {
  const isDark = useThemeMode();
  const router = useRouter();

  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const cardBorder = isDark ? '#334155' : '#DCE7F5';

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Tentang Aplikasi" showBack />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Identitas aplikasi */}
        <View
          className="rounded-[24px] overflow-hidden border"
          style={{
            borderColor: cardBorder,
            backgroundColor: cardBg,
            shadowColor: isDark ? '#000000' : '#1E4E8C',
            shadowOpacity: isDark ? 0 : 0.1,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 10 },
            elevation: isDark ? 0 : 4,
          }}
        >
          <LinearGradient
            colors={isDark ? ['#22304A', '#16233A'] : ['#F4F9FF', '#E3F2FD']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20, alignItems: 'center' }}
          >
            <View className="w-[88px] h-[88px] rounded-[26px] bg-white items-center justify-center overflow-hidden border border-white">
              <Image
                source={require('../../assets/images/logo-app.png')}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
              />
            </View>
            <Text className="text-xl font-extrabold text-onSurface dark:text-[#E3F2FD] mt-3">
              VersePhone
            </Text>
            <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1">
              Versi 1.0.0 · Toko ponsel resmi & bergaransi
            </Text>

            <View className="flex-row flex-wrap justify-center mt-4" style={{ gap: 6 }}>
              {['100% Original', 'Garansi Resmi', 'COD Tersedia'].map((chip) => (
                <View
                  key={chip}
                  className="px-3 py-1.5 rounded-full"
                  style={{
                    backgroundColor: isDark ? 'rgba(30,58,95,0.9)' : '#FFFFFF',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(144,202,249,0.35)' : 'rgba(33,150,243,0.22)',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: isDark ? '#90CAF9' : '#0D47A1',
                    }}
                  >
                    {chip}
                  </Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        </View>

        {/* Misi */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Tentang VersePhone
        </Text>
        <Text className="text-[13px] leading-[21px] text-onSurfaceVariant dark:text-[#90CAF9]">
          VersePhone adalah marketplace ponsel baru dan bergaransi yang dibuat untuk belanja
          gadget yang transparan, aman, dan mudah. Setiap unit melewati pemeriksaan tim kami
          sebelum dikirim, dan kondisi barang selalu dijelaskan apa adanya — jadi kamu tahu
          persis apa yang kamu beli.
        </Text>

        {/* Kenapa di sini */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Kenapa belanja di VersePhone
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {FITUR.map((f) => (
            <View
              key={f.title}
              className="rounded-[18px] p-3.5 border"
              style={{
                width: '48.5%',
                marginBottom: 10,
                backgroundColor: cardBg,
                borderColor: cardBorder,
              }}
            >
              <MaterialIcons name={f.icon} size={22} color={isDark ? '#90CAF9' : '#1976D2'} />
              <Text className="text-[13px] font-bold text-onSurface dark:text-[#E3F2FD] mt-2">
                {f.title}
              </Text>
              <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-0.5 leading-4">
                {f.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Komitmen */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-4 mb-2">
          Komitmen kami
        </Text>
        <View
          className="rounded-[20px] overflow-hidden border"
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
        >
          {KOMITMEN.map((item, index) => (
            <View
              key={item}
              className={`flex-row px-4 py-3 ${
                index === KOMITMEN.length - 1
                  ? ''
                  : 'border-b border-outlineVariant dark:border-[#334155]'
              }`}
            >
              <MaterialIcons name="check-circle" size={18} color="#22C55E" />
              <Text className="flex-1 ml-2.5 text-[12px] leading-5 text-onSurfaceVariant dark:text-[#90CAF9]">
                {item}
              </Text>
            </View>
          ))}
        </View>

        {/* Info aplikasi */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Informasi aplikasi
        </Text>
        <View
          className="rounded-[20px] overflow-hidden border"
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
        >
          {INFO.map((row, index) => (
            <View
              key={row.label}
              className={`flex-row items-center px-4 py-3 ${
                index === INFO.length - 1
                  ? ''
                  : 'border-b border-outlineVariant dark:border-[#334155]'
              }`}
            >
              <Text className="flex-1 text-[12px] text-onSurfaceVariant dark:text-[#90CAF9]">
                {row.label}
              </Text>
              <Text className="text-[12px] font-semibold text-onSurface dark:text-[#E3F2FD]">
                {row.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Aksi bantuan */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Butuh bantuan?
        </Text>
        <View
          className="rounded-[20px] overflow-hidden border"
          style={{ backgroundColor: cardBg, borderColor: cardBorder }}
        >
          <Aksi
            isDark={isDark}
            icon="forum"
            title="Chat Verse CS"
            text="Tanya langsung, dibalas cepat"
            onPress={() => openSupportChat()}
          />
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] ml-4" />
          <Aksi
            isDark={isDark}
            icon="help-outline"
            title="Pusat Bantuan"
            text="50 pertanyaan umum siap dijawab"
            onPress={() => router.push('/pusat-bantuan')}
          />
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] ml-4" />
          <Aksi
            isDark={isDark}
            icon="support-agent"
            title="Hubungi Kami"
            text="WhatsApp & email CS manusia"
            onPress={() => router.push('/hubungi-kami')}
          />
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] ml-4" />
          <Aksi
            isDark={isDark}
            icon="star-border"
            title="Beri Rating Aplikasi"
            text="Bantu kami memperbaiki aplikasi"
            onPress={() => router.push('/rating-aplikasi')}
          />
        </View>

        <Text className="text-center text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-6">
          © 2026 VerseGroup · Dibuat untuk pengguna di Indonesia
        </Text>
      </ScrollView>
    </View>
  );
}
