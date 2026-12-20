import React from 'react';
import { View, ScrollView, useWindowDimensions } from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TopAppBar } from '../../components/TopAppBar';
import ImageWithFallback from '../../components/ImageWithFallback';
import GlassCard from '../../components/GlassCard';
import { useCurrentArticle } from '../../store/article-view';
import { useThemeMode } from '../../store/theme-store';
import { useAiTranslatedText } from '../../store/language-store';

// Halaman khusus Detail Artikel (dibuka dari: kartu artikel di Home)
export default function ArticlePage() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { width } = useWindowDimensions();
  const article = useCurrentArticle();
  // Judul & isi artikel berasal dari DB (prosa panjang) -> diterjemahkan
  // lewat Gemini lalu di-cache, bukan MyMemory.
  const tTitle = useAiTranslatedText(article?.title || '');
  const safeBody =
    typeof article?.body === 'string' && article.body.trim()
      ? article.body
      : 'Detail artikel belum tersedia.';
  const tBody = useAiTranslatedText(safeBody);

  if (!article) {
    return (
      <View className="flex-1 bg-surface dark:bg-[#0F172A]">
        <TopAppBar title="Artikel" leftIcon="arrow-back" onLeftPress={() => router.back()} />
        <View className="flex-1 items-center justify-center px-6">
          <GlassCard isDark={isDark} radius={24} style={{ width: '100%', maxWidth: 360 }} contentStyle={{ padding: 24, alignItems: 'center' }}>
            <View className="w-16 h-16 rounded-[22px] items-center justify-center bg-primaryContainer dark:bg-[#1E3A5F]">
              <MaterialIcons name="article" size={30} color={isDark ? '#90CAF9' : '#0D47A1'} />
            </View>
            <Text className="text-[15px] text-onSurface dark:text-[#E3F2FD] font-semibold mt-4 text-center leading-6">
              Artikel tidak ditemukan. Kembali ke beranda untuk memilih artikel.
            </Text>
          </GlassCard>
        </View>
      </View>
    );
  }

  // Bersihkan judul dari spasi/newline sisa input admin.
  const rawTitle = String(article.title || '').replace(/\s+/g, ' ').trim();
  const title = String(tTitle || rawTitle).replace(/\s+/g, ' ').trim();
  // Isi artikel dari DB: tiap baris non-kosong = satu paragraf.
  const paragraphs = String(tBody || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const contentWidth = Math.min(width || 360, 760);
  const heroHeight = Math.round(Math.min(260, Math.max(200, contentWidth * 0.48)));
  const wide = width >= 600;

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Artikel" leftIcon="arrow-back" onLeftPress={() => router.back()} />

      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View className="w-full self-center px-4 pt-2" style={{ maxWidth: 760 }}>
          {/* Gambar utama artikel */}
          {article.image ? (
            <GlassCard isDark={isDark} radius={24} contentStyle={{ padding: 0 }}>
              <ImageWithFallback
                uri={article.image}
                className="bg-surfaceContainerLow dark:bg-[#1E293B]"
                style={{ width: '100%', height: heroHeight }}
              />
            </GlassCard>
          ) : null}

          {/* Kartu konten: judul, isi, sumber */}
          <GlassCard
            isDark={isDark}
            radius={24}
            style={{ marginTop: article.image ? 16 : 0 }}
            contentStyle={{ padding: 20 }}
          >
            <View className="flex-row items-center mb-3">
              <View className="flex-row items-center px-2.5 py-1 rounded-full bg-primaryContainer dark:bg-[#1E3A5F]">
                <MaterialIcons name="menu-book" size={13} color={isDark ? '#90CAF9' : '#0D47A1'} />
                <Text className="text-[11px] font-bold text-onPrimaryContainer dark:text-[#90CAF9] ml-1.5">
                  Artikel
                </Text>
              </View>
            </View>

            <Text
              className={`font-extrabold tracking-tight text-onSurface dark:text-[#E3F2FD] ${
                wide ? 'text-[28px] leading-[36px]' : 'text-[22px] leading-[30px]'
              }`}
            >
              {title}
            </Text>

            <View className="h-px bg-outlineVariant dark:bg-[#334155] my-4" />

            <View style={{ gap: 14 }}>
              {paragraphs.map((paragraph, index) => (
                <Text
                  key={index}
                  translate={false}
                  className="text-[15px] leading-[26px] text-onSurface dark:text-[#E3F2FD]"
                >
                  {paragraph}
                </Text>
              ))}
            </View>

            {article.sumber ? (
              <View className="mt-6 flex-row items-center rounded-[14px] bg-surfaceContainerLow dark:bg-[#1E293B] border border-outlineVariant dark:border-[#334155] px-3.5 py-3">
                <MaterialIcons name="link" size={15} color={isDark ? '#90CAF9' : '#2196F3'} />
                <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] ml-2 flex-1" numberOfLines={1}>
                  Sumber: {article.sumber}
                </Text>
              </View>
            ) : null}
          </GlassCard>
        </View>
      </ScrollView>
    </View>
  );
}
