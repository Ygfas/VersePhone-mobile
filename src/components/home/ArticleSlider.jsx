import React from 'react';
import { View, FlatList, TouchableOpacity, useWindowDimensions } from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import ImageWithFallback from '../ImageWithFallback';
import GlassCard from '../GlassCard';
import Skeleton from './Skeleton';
import PesanError from './PesanError';
import { useThemeMode } from '../../store/theme-store';
import { T, useTranslatedText } from '../../store/language-store';

// --- ARTICLE SLIDER COMPONENT ---
export default function ArticleSlider({ articles, onArticlePress, loading, error }) {
  const isDarkMode = useThemeMode();
  const { width } = useWindowDimensions();
  const CARD_WIDTH = Math.min((width || 360) - 32, 420);
  const tReadMore = useTranslatedText('Baca selengkapnya');

  if (loading) {
    return (
      <FlatList
        horizontal
        data={[1, 2]}
        keyExtractor={(i) => String(i)}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        renderItem={() => (
          <View
            style={{ width: CARD_WIDTH }}
            className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] overflow-hidden pb-4"
          >
            <Skeleton className="w-full h-[180px]" />
            <View className="p-4 gap-2.5">
              <Skeleton className="w-3/4 h-5" />
              <Skeleton className="w-full h-3.5" />
              <Skeleton className="w-2/3 h-3.5" />
              <Skeleton className="w-24 h-4 mt-1" />
            </View>
          </View>
        )}
      />
    );
  }

  if (error) {
    return <PesanError pesan={error} />;
  }

  return (
    <FlatList
      horizontal
      data={articles}
      keyExtractor={(item, index) => (item.id ? String(item.id) : String(index))}
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + 12}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onArticlePress(item)}
          style={{ width: CARD_WIDTH }}
        >
          <GlassCard isDark={isDarkMode} radius={20} contentStyle={{ padding: 0 }}>
            <ImageWithFallback
              uri={item.image}
              className="bg-surfaceContainerLow dark:bg-[#1E293B]"
              style={{ width: '100%', height: 180 }}
            />
            <View className="p-4">
              <Text
                className="text-onSurface dark:text-[#E3F2FD] font-bold text-[16px] leading-[22px]"
                numberOfLines={2}
              >
                <T>{item.title}</T>
              </Text>
              {item.summary ? (
                <Text
                  className="text-onSurfaceVariant dark:text-[#90CAF9] text-[13px] leading-5 mt-1.5"
                  numberOfLines={2}
                >
                  <T>{item.summary}</T>
                </Text>
              ) : null}
              <View className="flex-row items-center justify-between mt-3.5">
                <View className="flex-row items-center">
                  <MaterialIcons name="menu-book" size={14} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                  <Text className="text-onSurfaceVariant dark:text-[#90CAF9] text-xs ml-1.5 font-semibold">
                    {tReadMore}
                  </Text>
                </View>
                <View className="w-7 h-7 rounded-full items-center justify-center bg-primaryContainer dark:bg-[#1E3A5F]">
                  <MaterialIcons name="arrow-forward" size={15} color={isDarkMode ? '#90CAF9' : '#0D47A1'} />
                </View>
              </View>
            </View>
          </GlassCard>
        </TouchableOpacity>
      )}
    />
  );
}
