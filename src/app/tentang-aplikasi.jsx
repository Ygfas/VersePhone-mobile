import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { Image } from 'react-native';

export default function TentangAplikasiScreen() {
  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Tentang Aplikasi" showBack />
      <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
        <View className="items-center mb-8">
          <Image
            source={require("../../assets/images/logo-verse.png")}
            resizeMode="contain"
            className="w-32 h-32 self-center mb-1 overflow-hidden rounded-xl shadow-sm mt-10"
          />
          <Text className="text-2xl font-bold text-onSurface dark:text-white">VersePhone v1.0.0</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-gray-400">© 2026 VerseGroup</Text>
        </View>
        
        <Text className="text-onSurface dark:text-[#E3F2FD] leading-relaxed text-base">
          VersePhone adalah marketplace terpercaya untuk pembelian handphone baru dan bekas dengan kualitas terjamin. 
          Misi kami adalah menghadirkan pengalaman belanja gadget yang transparan, aman, dan mudah. 
          Setiap produk yang Anda beli telah melalui tahap pengecekan ketat oleh tim ahli kami untuk memastikan performa terbaik.
        </Text>
        
        <View className="mt-8">
          <Text className="font-bold text-onSurface dark:text-[#E3F2FD] mb-2">Komitmen Kami</Text>
          <Text className="text-onSurfaceVariant dark:text-gray-400 mb-4">
            - Transparansi kondisi produk sepenuhnya.
            - Garansi resmi dan garansi toko.
            - Pengiriman aman dengan asuransi.
            - Layanan pelanggan 24/7.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
