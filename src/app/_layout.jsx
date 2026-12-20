import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Image, Animated, Platform } from 'react-native';
import Text from '../components/Text.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'nativewind';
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
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 1500, useNativeDriver: false }),
        Animated.timing(progress, { toValue: 0, duration: 1500, useNativeDriver: false }),
      ])
    ).start();
  }, [fadeAnim, progress]);

  // Splash tampil minimal ~1 dtk (logo sempat terlihat), lalu langsung tutup
  // begitu app siap — tidak lagi menunggu 3 dtk tetap.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start(onFinish);
    }, 500);
    return () => clearTimeout(t);
  }, [ready, fadeAnim, onFinish]);

  return (
    <Animated.View className="flex-1 items-center justify-center bg-[#f9f9f9]" style={{ opacity: fadeAnim }}>
      <Image 
        source={require('../../assets/images/logo-verse.png')} 
        style={{ width: 256, height: 256 }}
        resizeMode="contain"
      />
      <Text className="text-dark text-2xl font-bold mt-4">VERSEPHONE</Text>
      
      <View className="w-48 h-1 mt-8 bg-gray-100 rounded-full overflow-hidden">
        <Animated.View 
          className="h-full bg-blue-900"
          style={{
            width: '40%',
            transform: [{
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-50, 150]
              })
            }]
          }}
        />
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
