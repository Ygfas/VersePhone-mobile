import React from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import Text from './Text.jsx';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { useThemeMode } from '../store/theme-store';
import { useTranslatedText } from '../store/language-store';

const destinations = [
  { name: 'Beranda', icon: 'home', iconActive: 'home', route: '/' },
  { name: 'Kategori', icon: 'category', iconActive: 'category', route: '/kategori' },
  { name: 'Wishlist', icon: 'favorite-border', iconActive: 'favorite', route: '/wishlist' },
  { name: 'Riwayat', icon: 'history', iconActive: 'history', route: '/history' },
  { name: 'Lainnya', icon: 'more-horiz', iconActive: 'more-horiz', route: '/more' },
];

const adminDestinations = [
  { name: 'Overview', icon: 'dashboard', iconActive: 'dashboard', route: '/overview' },
  { name: 'Invoice', icon: 'receipt-long', iconActive: 'receipt-long', route: '/invoice' },
  { name: 'Produk', icon: 'shopping-bag', iconActive: 'shopping-bag', route: '/produk' },
  { name: 'Artikel', icon: 'article', iconActive: 'article', route: '/artikel' },
  { name: 'Laporan', icon: 'analytics', iconActive: 'analytics', route: '/laporan' },
];

const ACTIVE_LIGHT = '#0D47A1';
const INACTIVE_LIGHT = '#000000';
const ACTIVE_DARK = '#90CAF9';
const INACTIVE_DARK = '#9CA3AF';

function NavItem({ item, isSelected, color, isAdmin, isDark }) {
  const router = useRouter();
  const tName = useTranslatedText(item.name);
  return (
    <TouchableOpacity
      onPress={() => router.navigate(item.route)}
      activeOpacity={0.7}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderRadius: 9999,
        overflow: 'hidden',
        backgroundColor: isSelected
          ? isDark
            ? 'rgba(255, 255, 255, 0.12)'
            : 'rgba(255, 255, 255, 0.42)'
          : 'transparent',
        borderWidth: isSelected ? 1 : 0,
        borderColor: isSelected
          ? isDark
            ? 'rgba(255, 255, 255, 0.28)'
            : 'rgba(255, 255, 255, 0.85)'
          : 'transparent',
      }}
    >
      <MaterialIcons name={isSelected ? item.iconActive : item.icon} size={22} color={color} />
      <Text
        numberOfLines={1}
        style={{
          color,
          fontSize: 11,
          marginTop: 2,
          fontWeight: isSelected ? '700' : '400',
        }}
      >
        {tName}
      </Text>
    </TouchableOpacity>
  );
}

export const NavigationBar = ({ isAdmin = false }) => {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const isDark = useThemeMode();
  const items = isAdmin ? adminDestinations : destinations;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: Math.max(insets.bottom, 16),
        left: 16,
        right: 16,
        alignItems: 'center',
      }}
    >
      {/* Lapisan 1: Outer Specular Rim (Bezel Kaca Tebal dengan Pantulan Cahaya Diagonal) */}
      <LinearGradient
        colors={
          isDark
            ? [
              'rgba(255, 255, 255, 0.45)',
              'rgba(255, 255, 255, 0.08)',
              'rgba(144, 202, 249, 0.12)',
              'rgba(255, 255, 255, 0.25)',
            ]
            : [
              'rgba(255, 255, 255, 0.98)',
              'rgba(255, 255, 255, 0.25)',
              'rgba(13, 71, 161, 0.08)',
              'rgba(255, 255, 255, 0.85)',
            ]
        }
        locations={[0, 0.35, 0.7, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: '100%',
          maxWidth: 448,
          borderRadius: 9999,
          padding: 1.5,
          shadowColor: isDark ? '#000000' : '#0F172A',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: isDark ? 0.55 : 0.16,
          shadowRadius: 24,
          elevation: 12,
        }}
      >
        {/* Lapisan 2: Container Kapsul Utama */}
        <View
          style={{
            width: '100%',
            borderRadius: 9999,
            overflow: 'hidden',
            backgroundColor: isDark
              ? 'rgba(15, 23, 42, 0.18)'
              : 'rgba(255, 255, 255, 0.1)',
          }}
        >
          {/* Lapisan 3: Real-Time Background Refraction Blur (~90% tembus pandang) */}
          <BlurView
            intensity={Platform.OS === 'ios' ? 45 : 32}
            tint={isDark ? 'dark' : 'light'}
            experimentalBlurMethod="dimezisBlurView"
            style={{ width: '100%' }}
          >
            {/* Lapisan 4: Deep Glass Depth & Top Specular Reflection */}
            <LinearGradient
              colors={
                isDark
                  ? [
                    'rgba(255, 255, 255, 0.16)', // kilau cahaya di bibir atas kaca
                    'rgba(15, 23, 42, 0.22)',    // badan kaca ultra-transparan
                    'rgba(2, 6, 23, 0.38)',      // kedalaman kaca di bagian bawah
                  ]
                  : [
                    'rgba(255, 255, 255, 0.52)', // kilau cahaya di bibir atas kaca
                    'rgba(255, 255, 255, 0.14)', // badan kaca 90% tembus
                    'rgba(226, 232, 240, 0.28)', // kedalaman refraksi bawah
                  ]
              }
              locations={[0, 0.45, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{
                width: '100%',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 8,
                paddingVertical: 6,
                borderRadius: 9999,
                borderWidth: 0.75,
                borderColor: isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(255, 255, 255, 0.65)',
              }}
            >
              {items.map((item) => {
                const isSelected = pathname === item.route;
                const color = isDark
                  ? isSelected
                    ? ACTIVE_DARK
                    : INACTIVE_DARK
                  : isSelected
                    ? ACTIVE_LIGHT
                    : INACTIVE_LIGHT;

                return (
                  <NavItem
                    key={item.name}
                    item={item}
                    isSelected={isSelected}
                    color={color}
                    isAdmin={isAdmin}
                    isDark={isDark}
                  />
                );
              })}
            </LinearGradient>
          </BlurView>
        </View>
      </LinearGradient>
    </View>
  );
};