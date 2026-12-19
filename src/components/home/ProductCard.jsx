import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import GlassCard from '../GlassCard';
import ImageWithFallback from '../ImageWithFallback';
import RatingStars from '../RatingStars';
import { T } from '../../store/language-store';

// Kartu produk di beranda (grid 2 kolom).
export default function ProductCard({ product, isDarkMode, isWish, onOpen, onToggleWish }) {
  return (
    <GlassCard isDark={isDarkMode} radius={16} style={{ width: '48%' }}>
      {/* GAMBAR DI ATAS — contain agar tidak terpotong */}
      <View className="w-full h-[176px] bg-white dark:bg-[#0F172A] relative overflow-hidden">
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Lihat ${product.name}`}
          style={{ width: '100%', height: '100%' }}
        >
          <ImageWithFallback
            uri={product.image}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            className="bg-white"
          />
        </TouchableOpacity>
        {/* WISHLIST — chip kaca di atas gambar */}
        <TouchableOpacity
          onPress={onToggleWish}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={isWish ? 'Hapus dari wishlist' : 'Tambah ke wishlist'}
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

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${product.brand} ${product.name}`}
        className="px-3 pt-2.5 pb-3"
        style={{ gap: 3 }}
      >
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
}
