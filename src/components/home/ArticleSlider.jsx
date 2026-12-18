import React from 'react';
import { View, FlatList, TouchableOpacity, useWindowDimensions } from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import ImageWithFallback from '../ImageWithFallback';
import Skeleton from './Skeleton';
import PesanError from './PesanError';
import { useThemeMode } from '../../store/theme-store';
import { T, useTranslatedText } from '../../store/language-store';

// --- ARTICLE SLIDER COMPONENT ---
export default function ArticleSlider({ articles, onArticlePress, loading, error }) {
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
