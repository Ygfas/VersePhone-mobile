import React from 'react';
import { View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { openSupportChat } from '../lib/support-chat-store';

const WHATSAPP = '+62 823-3064-5822';
const EMAIL = 'versephonevp.com';

const TIPS = [
  'Sertakan nomor pesanan (contoh: TRX-…) supaya riwayat cepat ditemukan.',
  'Untuk klaim garansi, lampirkan foto unit dan video unboxing.',
  'Jelaskan kendala sedetail mungkin: kapan muncul, pesan error, dan langkah yang sudah dicoba.',
  'Lapor maksimal 2×24 jam setelah paket diterima untuk unit cacat pabrikan.',
];

function Bantuan({ isDark, icon, title, text, onPress }) {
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

function Kontak({ isDark, icon, title, detail, onPress }) {
  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const cardBorder = isDark ? '#334155' : '#DCE7F5';
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className="rounded-[20px] p-4 mb-3 flex-row items-center border"
      style={{ backgroundColor: cardBg, borderColor: cardBorder }}
    >
      <View className="w-12 h-12 rounded-[16px] bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center">
        <MaterialIcons name={icon} size={24} color={isDark ? '#90CAF9' : '#0D47A1'} />
      </View>
      <View className="flex-1 ml-3.5">
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">{title}</Text>
        <Text className="text-[12px] text-primary dark:text-[#90CAF9] mt-0.5">{detail}</Text>
      </View>
      <View className="px-3 py-1.5 rounded-full bg-primaryContainer dark:bg-[#1E3A5F]">
        <Text className="text-[11px] font-bold text-onSurface dark:text-[#E3F2FD]">Buka</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function HubungiKamiScreen() {
  const isDark = useThemeMode();
  const router = useRouter();

  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const cardBorder = isDark ? '#334155' : '#DCE7F5';
  const textSub = isDark ? '#90CAF9' : '#4F453D';

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Hubungi Kami" showBack />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Header + CTA chat */}
        <View className="rounded-[24px] overflow-hidden">
          <LinearGradient
            colors={['#1976D2', '#2196F3']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 18 }}
          >
            <View className="w-12 h-12 rounded-[16px] items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}>
              <MaterialIcons name="support-agent" size={26} color="#FFFFFF" />
            </View>
            <Text className="text-lg font-extrabold text-white mt-3">Ada yang bisa kami bantu?</Text>
            <Text className="text-[12px] text-white/85 mt-1 leading-5">
              Verse CS siap membantu soal pesanan, pembayaran, pengiriman, dan garansi. Untuk
              pertanyaan umum, jawabannya instan — tanpa perlu menunggu.
            </Text>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => openSupportChat()}
              className="mt-4 flex-row items-center justify-center rounded-full bg-white py-3"
            >
              <MaterialIcons name="forum" size={18} color="#0D47A1" />
              <Text className="text-[13px] font-bold text-[#0D47A1] ml-2">Chat Verse CS sekarang</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Bantuan cepat */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Bantuan cepat
        </Text>
        <View className="rounded-[20px] overflow-hidden border" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
          <Bantuan
            isDark={isDark}
            icon="help-outline"
            title="Pusat Bantuan"
            text="50 pertanyaan umum, 9 kategori"
            onPress={() => router.push('/pusat-bantuan')}
          />
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] ml-4" />
          <Bantuan
            isDark={isDark}
            icon="receipt-long"
            title="Riwayat & status pesanan"
            text="Lacak pesanan dan resi pengiriman"
            onPress={() => router.navigate('/history')}
          />
          <View className="h-[1px] bg-outlineVariant dark:bg-[#334155] ml-4" />
          <Bantuan
            isDark={isDark}
            icon="star-border"
            title="Beri rating aplikasi"
            text="Saranmu membantu kami memperbaiki aplikasi"
            onPress={() => router.push('/rating-aplikasi')}
          />
        </View>

        {/* Kontak langsung */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-6 mb-2">
          Hubungi tim kami
        </Text>
        <Kontak
          isDark={isDark}
          icon="chat"
          title="WhatsApp CS"
          detail={`${WHATSAPP} · balasan tercepat`}
          onPress={() =>
            Linking.openURL(
              `https://wa.me/6282330645822?text=${encodeURIComponent(
                'Halo Verse CS, saya butuh bantuan.'
              )}`
            )
          }
        />
        <Kontak
          isDark={isDark}
          icon="email"
          title="Email support"
          detail={`${EMAIL} · untuk garansi & dokumen`}
          onPress={() =>
            Linking.openURL(
              `mailto:${EMAIL}?subject=${encodeURIComponent('Bantuan VersePhone')}`
            )
          }
        />

        {/* Tips agar cepat ditangani */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-4 mb-2">
          Agar cepat ditangani
        </Text>
        <View className="rounded-[20px] overflow-hidden border" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
          {TIPS.map((tip, index) => (
            <View
              key={tip}
              className={`flex-row px-4 py-3 ${
                index === TIPS.length - 1 ? '' : 'border-b border-outlineVariant dark:border-[#334155]'
              }`}
            >
              <View className="w-5 h-5 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center mt-0.5">
                <Text className="text-[10px] font-bold text-onSurface dark:text-[#E3F2FD]">
                  {index + 1}
                </Text>
              </View>
              <Text className="flex-1 ml-2.5 text-[12px] leading-5" style={{ color: textSub }}>
                {tip}
              </Text>
            </View>
          ))}
        </View>

        <Text className="text-center text-[11px] mt-6 leading-4" style={{ color: textSub }}>
          Verse CS menjawab pertanyaan umum kapan saja. Untuk urusan akun dan pesanan, tim kami
          membalas lewat WhatsApp atau email.
        </Text>
      </ScrollView>
    </View>
  );
}
