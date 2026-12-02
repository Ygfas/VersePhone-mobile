import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';

const FAQS = [
  { q: 'Bagaimana cara memesan HP di VersePhone?', a: 'Pilih produk, masuk ke detail, klik Beli Sekarang atau Keranjang, pilih alamat, lalu selesaikan pembayaran.' },
  { q: 'Metode pembayaran apa saja yang didukung?', a: 'Kami mendukung transfer bank, e-wallet (GoPay, OVO, Dana), QRIS, dan COD (Bayar di Tempat).' },
  { q: 'Berapa lama waktu pengiriman barang?', a: 'Pengiriman reguler memakan waktu 2-4 hari kerja tergantung lokasi Anda. Tersedia juga pengiriman instant.' },
  { q: 'Bagaimana cara melakukan klaim garansi?', a: 'Hubungi layanan pelanggan kami melalui menu Hubungi Kami dengan menyertakan nomor pesanan dan video unboxing.' },
];

export default function PusatBantuanScreen() {
  const router = useRouter();
  const isDark = useThemeMode();
  const [search, setSearch] = useState('');
  const [expandedIndex, setExpandedIndex] = useState(null);

  const filteredFaqs = FAQS.filter(item => 
    item.q.toLowerCase().includes(search.toLowerCase()) || 
    item.a.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Pusat Bantuan" showBack />
      <ScrollView contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>
        <View className="bg-primary rounded-[20px] p-5 mb-5 shadow-sm">
          <Text className="text-white text-lg font-bold mb-1">Ada yang bisa kami bantu?</Text>
          <Text className="text-white/85 text-xs mb-4">Cari topik atau pertanyaan seputar layanan VersePhone</Text>
          <View className="flex-row items-center bg-white dark:bg-[#1E293B] rounded-full px-4 h-12">
            <MaterialIcons name="search" size={20} color="#80756C" style={{ marginRight: 8 }} />
            <TextInput
              placeholder="Cari kendala atau pertanyaan..."
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
              className="flex-1 text-sm text-onSurface dark:text-white"
            />
          </View>
        </View>

        <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mb-3">Pertanyaan Populer</Text>
        
        {filteredFaqs.map((faq, index) => {
          const isExpanded = expandedIndex === index;
          return (
            <TouchableOpacity
              key={index}
              activeOpacity={0.8}
              onPress={() => setExpandedIndex(isExpanded ? null : index)}
              className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[16px] p-4 mb-3 border border-outlineVariant dark:border-[#334155]"
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD] flex-1 mr-2">{faq.q}</Text>
                <MaterialIcons name={isExpanded ? "expand-less" : "expand-more"} size={22} color={isDark ? "#90CAF9" : "#0D47A1"} />
              </View>
              {isExpanded && (
                <Text className="text-xs text-onSurfaceVariant dark:text-gray-300 mt-3 pt-3 border-t border-outlineVariant dark:border-[#334155] leading-relaxed">
                  {faq.a}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}

        {filteredFaqs.length === 0 && (
          <View className="items-center py-10">
            <MaterialIcons name="search-off" size={40} color="#80756C" />
            <Text className="text-sm text-onSurfaceVariant mt-2">Tidak ditemukan jawaban yang sesuai.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
