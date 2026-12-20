import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Image, Animated, Platform, useWindowDimensions } from 'react-native';
import Text from '../components/Text.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'nativewind';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeMode } from '../store/theme-store';
import { checkSession } from '../store/auth';
import { registerPushToken, listenPushTap } from '../lib/push';
import * as SplashScreen from 'expo-splash-screen';
import '../global.css';
import CustomAlert from '../components/CustomAlert';
import SupportChat from '../components/SupportChat';
import ErrorBoundary from '../components/ErrorBoundary';
import { useVerseAlert } from '../hooks/useVerseAlert';

SplashScreen.preventAutoHideAsync();

function CustomSplash({ onFinish, ready }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [introAnim] = useState(() => new Animated.Value(0));
  const [dots] = useState(() => [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.spring(introAnim, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
    ]).start();

    const loops = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 130),
          Animated.timing(dot, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 280, useNativeDriver: true }),
          Animated.delay((dots.length - 1 - i) * 130),
        ])
      )
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [fadeAnim, introAnim, dots]);

  // Splash tampil 2 detik supaya logo sempat terlihat, lalu fade out cepat.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(onFinish);
    }, 2000);
    return () => clearTimeout(t);
  }, [ready, fadeAnim, onFinish]);

  // Logo selalu di tengah & proporsional di HP, tablet, maupun jendela web.
  const minSide = Math.min(width || 360, height || 640);
  const markSize = Math.round(Math.min(220, Math.max(120, minSide * 0.44)));

  return (
    <Animated.View
      style={{
        flex: 1,
        width: '100%',
        minHeight: height || 640,
        backgroundColor: '#FFFFFF',
        opacity: fadeAnim,
      }}
    >
      {/* Logo di tengah layar, polos tanpa plat/shadow */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
        <Animated.View
          style={{
            alignItems: 'center',
            transform: [{ scale: introAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          }}
        >
          <Image
            source={require('../../assets/images/logo-verse-mark.png')}
            resizeMode="contain"
            style={{ width: markSize, height: markSize }}
          />
        </Animated.View>
      </View>

      {/* Nama aplikasi hitam di paling bawah + animasi loading singkat */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: Math.max(insets.bottom, 16) + 34,
          alignItems: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 14, marginBottom: 12 }}>
          {dots.map((dot, i) => (
            <Animated.View
              key={i}
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                marginHorizontal: 3,
                backgroundColor: '#161616',
                opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
                transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
              }}
            />
          ))}
        </View>
        <Text translate={false} className="text-[22px] font-extrabold tracking-[4px]" style={{ color: '#161616' }}>
          VERSEPHONE
        </Text>
      </View>
    </Animated.View>
  );
}

export default function RootLayout() {
  const isDark = useThemeMode();
  const { setColorScheme } = useColorScheme();
  const [appReady, setAppReady] = useState(false);
  const [splashFinished, setSplashFinished] = useState(false);
  const { alertConfig, hide } = useVerseAlert();
  const finishSplash = useCallback(() => setSplashFinished(true), []);

  useEffect(() => {
    setColorScheme(isDark ? 'dark' : 'light');
    (async () => {
      await SplashScreen.hideAsync();
      setAppReady(true);
    })();
  }, [isDark, setColorScheme]);

  // Pulihkan sesi login sekali saat app dibuka supaya semua layar langsung
  // tahu status login tanpa harus membuka tab Akun lebih dulu.
  useEffect(() => {
    checkSession();
  }, []);

  // Daftarkan HP untuk notifikasi (push) & tangani tap notifikasi.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    registerPushToken().catch((e) => {
      if (__DEV__) console.warn('[push] register token gagal:', e?.message);
    });
    return listenPushTap((route) => router.push(route));
  }, []);

  if (!splashFinished) {
    return <CustomSplash ready={appReady} onFinish={finishSplash} />;
  }

  return (
    <ErrorBoundary>
      <View className={isDark ? 'dark flex-1' : 'flex-1'} style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {alertConfig && <CustomAlert visible title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} onClose={hide} />}
      <Stack screenOptions={{
                    headerShown: false,
              animation: 'slide_from_right',
              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
            }}>
              <Stack.Screen name="(tabs)" options={{ cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' } }} />
                          <Stack.Screen name="(admin)" options={{ cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' } }} />
              <Stack.Screen name="loading" options={{ animation: 'fade' }} />
              <Stack.Screen name="google-auth" options={{ animation: 'fade' }} />
              <Stack.Screen name="rating-aplikasi" options={{
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="detail" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="compare" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="search" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="liked-trigger" options={{ animation: 'fade' }} />
              <Stack.Screen name="login" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="signup" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="lupa-password" options={{
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="more-sign" options={{ 
                animation: 'slide_from_right',
                cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
              }} />
              <Stack.Screen name="payment" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
              <Stack.Screen name="voucher" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
              <Stack.Screen name="pusat-bantuan" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
              <Stack.Screen name="hubungi-kami" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
                            <Stack.Screen name="cart" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
                            <Stack.Screen name="checkout" options={{ 
                              animation: 'slide_from_right',
                              cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                            }} />
                            <Stack.Screen name="alamat-pengiriman" options={{ 
                                            animation: 'slide_from_right',
                                            cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                                          }} />
                                          <Stack.Screen name="pilih-lokasi-peta" options={{ 
                                            animation: 'slide_from_right',
                                            cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                                          }} />
                                          <Stack.Screen name="notifikasi" options={{ 
                                            animation: 'slide_from_right',
                                            cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                                          }} />
                                          <Stack.Screen name="edit-profil" options={{ 
                                            animation: 'slide_from_right',
                                            cardStyle: { backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }
                                          }} />
                          </Stack>
      <SupportChat />
      </View>
    </ErrorBoundary>
  );
}
