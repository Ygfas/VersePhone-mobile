import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import Text from '../components/Text.jsx';
import TextInput from '../components/TextInput';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { FAQS, FAQS_EN, KATEGORI, searchFaqs } from '../lib/faq-search';
import { openSupportChat } from '../lib/support-chat-store';
import { tr, useLanguage } from '../store/language-store';

export default function PusatBantuanScreen() {
  const isDark = useThemeMode();
  const router = useRouter();
  const { q } = useLocalSearchParams();
  const lang = useLanguage();
  const faqList = lang === 'en' ? FAQS_EN : FAQS;

  const [search, setSearch] = useState('');
  const [kategori, setKategori] = useState('Semua');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    if (typeof q === 'string' && q) {
      setSearch(q);
      setKategori('Semua');
    }
  }, [q]);

  const results = useMemo(() => {
    let list = search.trim() ? searchFaqs(search, faqList) : faqList;
    if (kategori !== 'Semua') list = list.filter((f) => f.kategori === kategori);
    return list;
  }, [search, kategori, faqList]);

  // Saat tidak sedang mencari/memfilter, tampilkan per topik supaya mudah dipindai.
  const groups = useMemo(() => {
    if (search.trim() || kategori !== 'Semua') return null;
    const map = new Map();
    for (const f of results) {
      if (!map.has(f.kategori)) map.set(f.kategori, []);
      map.get(f.kategori).push(f);
    }
    return Array.from(map.entries());
  }, [results, search, kategori]);

  const textMain = isDark ? '#E3F2FD' : '#0F172A';
  const textSub = isDark ? '#90CAF9' : '#4F453D';

  const FaqRow = ({ faq }) => {
    const isOpen = expanded === faq.id;
    return (
      <View
        style={{
          marginBottom: 10,
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(71,85,105,0.6)' : 'rgba(255,255,255,0.95)',
          shadowColor: isDark ? '#000000' : '#1E4E8C',
          shadowOpacity: isDark ? 0.25 : 0.07,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: isDark ? 0 : 2,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setExpanded(isOpen ? null : faq.id)}
          style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}
        >
          <Text translate={false} style={{ flex: 1, fontSize: 14, fontWeight: '700', color: textMain, lineHeight: 20 }}>
            {faq.q}
          </Text>
          <MaterialIcons
            name={isOpen ? 'expand-less' : 'expand-more'}
            size={22}
            color={isDark ? '#90CAF9' : '#0D47A1'}
          />
        </TouchableOpacity>

        {isOpen && (
          <View
            style={{
              paddingHorizontal: 14,
              paddingBottom: 14,
              borderTopWidth: 1,
              borderTopColor: isDark ? 'rgba(51,65,85,0.8)' : 'rgba(157,187,219,0.4)',
            }}
          >
            <Text translate={false} style={{ fontSize: 13, lineHeight: 20, color: textSub, marginTop: 10 }}>{faq.a}</Text>
            <TouchableOpacity
              onPress={() => openSupportChat(faq.q)}
              style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, alignSelf: 'flex-start' }}
            >
              <MaterialIcons name="forum" size={14} color={isDark ? '#90CAF9' : '#1976D2'} />
              <Text
                style={{ fontSize: 12, fontWeight: '700', marginLeft: 5, color: isDark ? '#90CAF9' : '#1976D2' }}
              >
                Tanya CS tentang ini
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Pusat Bantuan" showBack />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header pencarian */}
        <View style={{ borderRadius: 22, overflow: 'hidden', marginBottom: 14 }}>
          <LinearGradient
            colors={['#1976D2', '#2196F3']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 18 }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800' }}>Ada yang bisa kami bantu?</Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 4 }}>
              {FAQS.length} pertanyaan siap dijawab — atau chat langsung dengan Verse CS
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : '#FFFFFF',
                borderRadius: 999,
                paddingHorizontal: 14,
                height: 44,
                marginTop: 14,
              }}
            >
              <MaterialIcons
                name="search"
                size={19}
                color={isDark ? '#90CAF9' : '#80756C'}
                style={{ marginRight: 8 }}
              />
              <TextInput
                placeholder={tr('Cari kendala atau pertanyaan...')}
                placeholderTextColor={isDark ? '#9CA3AF' : '#79747E'}
                value={search}
                onChangeText={setSearch}
                style={{ flex: 1, fontSize: 13, color: textMain }}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} accessibilityLabel="Hapus pencarian">
                  <MaterialIcons name="close" size={18} color={isDark ? '#9CA3AF' : '#80756C'} />
                </TouchableOpacity>
              )}
            </View>
          </LinearGradient>
        </View>

        {/* CTA chat CS */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: 18,
            padding: 14,
            marginBottom: 16,
            backgroundColor: isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(71,85,105,0.6)' : 'rgba(255,255,255,0.95)',
            shadowColor: isDark ? '#000000' : '#1E4E8C',
            shadowOpacity: isDark ? 0.25 : 0.08,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 7 },
            elevation: isDark ? 0 : 3,
          }}
        >
          <LinearGradient
            colors={['#5AB0F8', '#1976D2']}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialIcons name="support-agent" size={21} color="#FFFFFF" />
          </LinearGradient>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: textMain }}>Verse CS</Text>
            <Text style={{ fontSize: 11, color: textSub, marginTop: 2 }}>
              Online — tanya apa saja, dibalas langsung
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => openSupportChat()}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? '#90CAF9' : '#0D47A1' }}>
              Chat
            </Text>
          </TouchableOpacity>
        </View>

        {/* Filter kategori */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
          {KATEGORI.map((k) => {
            const active = kategori === k;
            return (
              <TouchableOpacity
                key={k}
                activeOpacity={0.85}
                onPress={() => {
                  setKategori(k);
                  setExpanded(null);
                }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: active
                    ? isDark
                      ? '#1E3A5F'
                      : '#E3F2FD'
                    : isDark
                      ? 'rgba(30,41,59,0.7)'
                      : 'rgba(255,255,255,0.85)',
                  borderWidth: 1,
                  borderColor: active
                    ? isDark
                      ? 'rgba(144,202,249,0.5)'
                      : 'rgba(33,150,243,0.45)'
                    : isDark
                      ? 'rgba(71,85,105,0.6)'
                      : 'rgba(157,187,219,0.55)',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? (isDark ? '#90CAF9' : '#0D47A1') : textSub,
                  }}
                >
                  {k}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Daftar pertanyaan */}
        {groups
          ? groups.map(([nama, items]) => (
              <View key={nama} style={{ marginBottom: 6 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: textMain,
                    marginBottom: 8,
                    marginTop: 6,
                    letterSpacing: 0.2,
                  }}
                >
                  {nama}
                </Text>
                {items.map((faq) => (
                  <FaqRow key={faq.id} faq={faq} />
                ))}
              </View>
            ))
          : results.map((faq) => <FaqRow key={faq.id} faq={faq} />)}

        {results.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 28 }}>
            <MaterialIcons name="search-off" size={40} color={isDark ? '#64748B' : '#80756C'} />
            <Text style={{ fontSize: 13, color: textSub, marginTop: 8, textAlign: 'center' }}>
              Belum ada jawaban untuk “{search.trim()}”.
            </Text>
            <TouchableOpacity
              onPress={() => openSupportChat(search.trim() || null)}
              style={{
                marginTop: 14,
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderRadius: 999,
                backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: isDark ? '#90CAF9' : '#0D47A1' }}>
                Tanya Verse CS
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Kontak lain */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/hubungi-kami')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 18,
            padding: 14,
            borderRadius: 16,
            backgroundColor: isDark ? 'rgba(30,41,59,0.85)' : 'rgba(255,255,255,0.9)',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(71,85,105,0.6)' : 'rgba(255,255,255,0.95)',
          }}
        >
          <MaterialIcons name="headset-mic" size={20} color={isDark ? '#90CAF9' : '#0D47A1'} />
          <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: textMain, marginLeft: 10 }}>
            Butuh bantuan lain? Hubungi Kami
          </Text>
          <MaterialIcons name="chevron-right" size={22} color={isDark ? '#64748B' : '#80756C'} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
