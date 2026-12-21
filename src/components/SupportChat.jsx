import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Keyboard,
  ScrollView,
  TouchableOpacity,
  View} from 'react-native';
import Text from './Text.jsx';
import TextInput from './TextInput';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeMode } from '../store/theme-store';
import { useAuth } from '../store/auth';
import { findAnswer, FAQS_EN } from '../lib/faq-search';
import { askSupport } from '../lib/support-ai';
import { useLanguage, tr } from '../store/language-store';
import { closeSupportChat, openSupportChat, useSupportChat } from '../lib/support-chat-store';

const GREETING =
  'Halo Kak! Aku Verse CS 👋 Ada yang bisa aku bantu soal pesanan, pembayaran, pengiriman, atau garansi?';
const QUICK = ['Lacak pesanan saya', 'Metode pembayaran', 'Klaim garansi', 'Cara pesan HP'];

let seq = 0;
const newId = (p) => `${p}${++seq}`;

// Satu thread per akun: chat user A tidak menumpuk ke user B di perangkat yang sama.
const threads = new Map();
const newThread = () => [{ id: newId('b'), role: 'bot', text: GREETING }];

function TypingDots({ color }) {
  const dots = useMemo(() => [0, 1, 2].map(() => new Animated.Value(0)), []);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.stagger(
        130,
        dots.map((v) =>
          Animated.sequence([
            Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: true }),
            Animated.timing(v, { toValue: 0, duration: 320, useNativeDriver: true }),
          ])
        )
      )
    );
    loop.start();
    return () => loop.stop();
  }, [dots]);

  return (
    <View style={{ flexDirection: 'row', gap: 4, paddingVertical: 2 }}>
      {dots.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: color,
            opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
            transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }],
          }}
        />
      ))}
    </View>
  );
}

export default function SupportChat() {
  const isDark = useThemeMode();
  const lang = useLanguage();
  const router = useRouter();
  const segments = useSegments();
  // Bot hanya untuk layar user — sembunyikan di admin dan checkout.
  const hidden = segments[0] === '(admin)' || segments.includes('checkout');
  const insets = useSafeAreaInsets();
  const { open, preset, seq: openSeq } = useSupportChat();
  const { user } = useAuth();
  const userKey = user
    ? user.id_user || user.id || user.email || user.username || 'user'
    : 'guest';

  const [messages, setMessages] = useState(newThread);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [kbHeight, setKbHeight] = useState(0);

  const listRef = useRef(messages);
  const scrollRef = useRef(null);
  const busy = useRef(false);
  const handledPreset = useRef(0);
  const threadUser = useRef(userKey);

  // Keyboard terbuka: lipat tinggi sheet supaya header + input tetap terlihat
  // (Android edge-to-edge tidak mengecilkan window lagi).
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKbHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Tombol back Android menutup chat (sebelumnya ditangani Modal onRequestClose).
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSupportChat();
      return true;
    });
    return () => sub.remove();
  }, [open]);

  // Ganti akun → pakai thread milik akun itu, bukan menumpuk riwayat akun lain.
  useEffect(() => {
    if (threadUser.current === userKey) return;
    threads.set(threadUser.current, listRef.current);
    threadUser.current = userKey;
    const saved = threads.get(userKey);
    listRef.current = saved || newThread();
    setMessages(listRef.current);
    setInput(''); // draft akun sebelumnya jangan ikut ke akun baru
    setTyping(false);
    busy.current = false;
  }, [userKey]);

  const append = (msg) => {
    listRef.current = [...listRef.current, msg];
    setMessages(listRef.current);
  };

  const send = useCallback(async (raw) => {
    const text = String(raw || '').trim();
    if (!text || busy.current) return;
    busy.current = true;
    setInput('');
    // Kunci thread saat kirim: balasan yang telat tidak boleh masuk ke akun lain.
    const key = threadUser.current;
    append({ id: newId('u'), role: 'user', text, raw: true });

    // Langkah 1: jawab dari knowledge base lokal — tidak memakai token.
    const local = findAnswer(text, lang === 'en' ? FAQS_EN : undefined);
    if (local) {
      setTimeout(() => {
        if (threadUser.current !== key) return;
        append({
          id: newId('b'),
          role: 'bot',
          text: local.entry.a,
          faqQ: local.entry.q,
          raw: lang === 'en',
        });
        busy.current = false;
      }, 320);
      return;
    }

    // Langkah 2: baru panggil Gemini untuk pertanyaan yang tidak ada di FAQ.
    setTyping(true);
    const { text: reply } = await askSupport(
      listRef.current.map((m) => ({ role: m.role, text: m.text })),
      { lang }
    );
    if (threadUser.current !== key) return;
    setTyping(false);
    append({ id: newId('b'), role: 'bot', text: reply, raw: lang === 'en' });
    busy.current = false;
  }, [lang]);

  // Tombol "Tanya CS" di Pusat Bantuan membuka widget ini dengan pertanyaan terisi.
  useEffect(() => {
    if (!open || !preset || openSeq === handledPreset.current) return;
    handledPreset.current = openSeq;
    send(preset);
  }, [open, preset, openSeq, send]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [open, messages, typing, kbHeight]);

  const goHelp = () => {
    closeSupportChat();
    router.push('/pusat-bantuan');
  };

  const openFaq = useCallback((q) => {
    closeSupportChat();
    router.push({ pathname: '/pusat-bantuan', params: { q } });
  }, [router]);

  const botBg = isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.92)';
  const botBorder = isDark ? 'rgba(71,85,105,0.65)' : 'rgba(255,255,255,0.95)';
  const botText = isDark ? '#E3F2FD' : '#0F172A';

  // Baris pesan tidak perlu di-render ulang tiap kali user mengetik.
  const renderMessage = useCallback(
    (m) => {
      const isUser = m.role === 'user';
      return (
        <View
          key={m.id}
          style={{
            marginBottom: 10,
            alignItems: isUser ? 'flex-end' : 'flex-start',
          }}
        >
          {isUser ? (
            <LinearGradient
              colors={['#5AB0F8', '#1976D2']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                maxWidth: '82%',
                borderRadius: 18,
                borderTopRightRadius: 6,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.45)',
              }}
            >
              <Text translate={!m.raw} style={{ color: '#FFFFFF', fontSize: 14, lineHeight: 20 }}>{m.text}</Text>
            </LinearGradient>
          ) : (
            <>
              <View
                style={{
                  maxWidth: '86%',
                  backgroundColor: botBg,
                  borderRadius: 18,
                  borderTopLeftRadius: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderWidth: 1,
                  borderColor: botBorder,
                  shadowColor: isDark ? '#000000' : '#1E4E8C',
                  shadowOpacity: isDark ? 0.3 : 0.1,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: isDark ? 0 : 2,
                }}
              >
                <Text translate={!m.raw} style={{ color: botText, fontSize: 14, lineHeight: 21 }}>{m.text}</Text>
              </View>
              {m.faqQ ? (
                <TouchableOpacity
                  onPress={() => openFaq(m.faqQ)}
                  style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, paddingVertical: 2 }}
                >
                  <MaterialIcons name="menu-book" size={12} color={isDark ? '#90CAF9' : '#1976D2'} />
                  <Text
                    style={{
                      fontSize: 11,
                      marginLeft: 4,
                      color: isDark ? '#90CAF9' : '#1976D2',
                      fontWeight: '600',
                    }}
                  >
                    Dari Pusat Bantuan • lihat detail
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      );
    },
    [isDark, botBg, botBorder, botText, openFaq]
  );

  const shell = isDark ? ['#22304A', '#16233A'] : ['#FFFFFF', '#EAF2FC'];
  const winH = Dimensions.get('window').height;
  if (hidden) return null;
  const sheetHeight = Math.round(
    Math.max(280, Math.min(winH * 0.78, winH - kbHeight - (insets.top || 0) - 12))
  );

  return (
    <>
      {!open && kbHeight === 0 && (
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', right: 18, bottom: (insets.bottom || 0) + 110, zIndex: 50 }}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel="Chat dengan customer service"
            onPress={() => openSupportChat()}
            style={{
              width: 58,
              height: 58,
              borderRadius: 29,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(144,202,249,0.35)' : 'rgba(13,71,161,0.12)',
              shadowColor: isDark ? '#000000' : '#1565C0',
              shadowOpacity: isDark ? 0.45 : 0.28,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 12,
            }}
          >
            <MaterialIcons name="support-agent" size={27} color="#1976D2" />
            <View
              style={{
                position: 'absolute',
                top: 5,
                right: 6,
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: '#22C55E',
                borderWidth: 2,
                borderColor: '#FFFFFF',
              }}
            />
          </TouchableOpacity>
        </View>
      )}

      {open && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(6,15,30,0.45)',
          }}
        >
          <TouchableOpacity activeOpacity={1} style={{ flex: 1 }} onPress={closeSupportChat} />
          {/* Overlay, bukan Modal: event keyboard tetap terdeteksi di Android
              edge-to-edge, jadi sheet ikut naik di atas keyboard. */}
          <View style={{ paddingBottom: kbHeight }}>
            <View
              style={{
                height: sheetHeight,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                overflow: 'hidden',
                shadowColor: '#0B2545',
                shadowOpacity: 0.35,
                shadowRadius: 22,
                shadowOffset: { width: 0, height: -8 },
                elevation: isDark ? 0 : 18,
              }}
            >
              <LinearGradient colors={shell} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
                {/* Header */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingTop: 10,
                    paddingBottom: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? 'rgba(51,65,85,0.8)' : 'rgba(157,187,219,0.35)',
                  }}
                >
                  <View
                    style={{
                      alignSelf: 'center',
                      width: 40,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: isDark ? 'rgba(148,163,184,0.5)' : 'rgba(13,71,161,0.18)',
                      marginBottom: 12,
                    }}
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <LinearGradient
                      colors={['#5AB0F8', '#1976D2']}
                      style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <MaterialIcons name="support-agent" size={22} color="#FFFFFF" />
                    </LinearGradient>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: botText }}>Verse CS</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <View
                          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#22C55E', marginRight: 6 }}
                        />
                        <Text style={{ fontSize: 11, color: isDark ? '#90CAF9' : '#4F453D' }}>
                          Online • balas cepat
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={goHelp}
                      accessibilityLabel="Buka pusat bantuan"
                      style={{ padding: 8, marginRight: 2 }}
                    >
                      <MaterialIcons name="help-outline" size={22} color={isDark ? '#90CAF9' : '#0D47A1'} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={closeSupportChat} accessibilityLabel="Tutup chat" style={{ padding: 8 }}>
                      <MaterialIcons name="close" size={22} color={isDark ? '#E3F2FD' : '#0F172A'} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Pesan */}
                <ScrollView
                  ref={scrollRef}
                  style={{ flex: 1 }}
                  contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {messages.map(renderMessage)}

                  {typing && (
                    <View
                      style={{
                        alignSelf: 'flex-start',
                        backgroundColor: botBg,
                        borderRadius: 18,
                        borderTopLeftRadius: 6,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        borderWidth: 1,
                        borderColor: botBorder,
                        marginBottom: 10,
                      }}
                    >
                      <TypingDots color={isDark ? '#90CAF9' : '#1976D2'} />
                    </View>
                  )}
                </ScrollView>

                {/* Saran cepat */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  style={{ flexGrow: 0, flexShrink: 0 }}
                  contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 2, paddingBottom: 8, gap: 8 }}
                >
                  {QUICK.map((q) => {
                    // Di mode EN chip & pertanyaan yang dikirim ikut bahasa Inggris.
                    const qLabel = lang === 'en' ? tr(q) : q;
                    return (
                    <TouchableOpacity
                      key={q}
                      onPress={() => send(qLabel)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: isDark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.85)',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(71,85,105,0.65)' : 'rgba(157,187,219,0.6)',
                      }}
                    >
                      <Text style={{ fontSize: 12, color: isDark ? '#90CAF9' : '#0D47A1', fontWeight: '600' }}>
                        {qLabel}
                      </Text>
                    </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Input */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    paddingHorizontal: 14,
                    paddingTop: 8,
                    paddingBottom: 14 + (insets.bottom || 0),
                    borderTopWidth: 1,
                    borderTopColor: isDark ? 'rgba(51,65,85,0.8)' : 'rgba(157,187,219,0.35)',
                  }}
                >
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderRadius: 22,
                      paddingHorizontal: 14,
                      minHeight: 44,
                      backgroundColor: isDark ? 'rgba(15,23,42,0.65)' : '#F8FBFF',
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(51,65,85,0.9)' : 'rgba(157,187,219,0.55)',
                    }}
                  >
                    <TextInput
                      value={input}
                      onChangeText={setInput}
                      placeholder="Tulis pertanyaanmu..."
                      placeholderTextColor={isDark ? '#9CA3AF' : '#79747E'}
                      multiline
                      onSubmitEditing={() => send(input)}
                      blurOnSubmit={false}
                      style={{
                        flex: 1,
                        fontSize: 14,
                        color: isDark ? '#E3F2FD' : '#0F172A',
                        maxHeight: 96,
                        paddingVertical: 10,
                      }}
                    />
                  </View>
                  <TouchableOpacity
                    onPress={() => send(input)}
                    accessibilityLabel="Kirim pesan"
                    style={{ marginLeft: 8 }}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={input.trim() ? ['#5AB0F8', '#1976D2'] : ['#CBD5E1', '#CBD5E1']}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.65)',
                      }}
                    >
                      <MaterialIcons name="send" size={20} color="#FFFFFF" />
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>
          </View>
        </View>
      )}
    </>
  );
}
