import React from 'react';
import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import Text from './Text.jsx';
import { T } from '../store/language-store';
import { useThemeMode } from '../store/theme-store';
import GlassCard from './GlassCard';
import { AuthButton } from './auth-ui';

// Tampilan seragam untuk fitur yang wajib login (sama dengan gate di
// keranjang/wishlist/notifikasi/edit-profil). Gaya: neumorphism x glassmorphism
// (GlassCard + lingkaran ikon timbul + tombol gradien auth).
export default function LoginGate({ message = 'Login terlebih dahulu untuk menggunakan fitur ini.' }) {
  const router = useRouter();
  const isDark = useThemeMode();

  return (
    <View className="flex-1 justify-center px-6" style={{ paddingBottom: 100 }}>
      <GlassCard
        isDark={isDark}
        radius={24}
        style={{ width: '100%', maxWidth: 360, alignSelf: 'center' }}
        contentStyle={{ alignItems: 'center', paddingHorizontal: 24, paddingVertical: 28 }}
      >
        <View
          className="w-24 h-24 rounded-full items-center justify-center"
          style={{
            backgroundColor: isDark ? '#1E3A5F' : '#E3F2FD',
            shadowColor: isDark ? '#000000' : '#1E4E8C',
            shadowOpacity: isDark ? 0.35 : 0.18,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 7 },
            elevation: isDark ? 0 : 4,
          }}
        >
          <MaterialIcons name="lock" size={42} color={isDark ? '#90CAF9' : '#2196F3'} />
        </View>
        <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">
          <T>Silakan Login</T>
        </Text>
        <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
          <T>{message}</T>
        </Text>
        <AuthButton
          title="Masuk"
          icon="login"
          onPress={() => router.push('/login')}
          style={{ marginTop: 24, alignSelf: 'stretch' }}
        />
      </GlassCard>
    </View>
  );
}
