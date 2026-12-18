import React from 'react';
import { View } from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import GlassCard from '../GlassCard';
import { useThemeMode } from '../../store/theme-store';

// Tampilan error seragam untuk semua bagian di home screen.
// Gaya mengikuti kartu produk (neumorphism x glassmorphism via GlassCard).
export default function PesanError({ pesan }) {
  const isDarkMode = useThemeMode();
  return (
    <View className="w-full px-4 py-3">
      <GlassCard isDark={isDarkMode} radius={18}>
        <View className="flex-row items-center gap-3 px-4 py-3.5">
          <View
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{ backgroundColor: isDarkMode ? '#3B1E24' : '#FDE8E8' }}
          >
            <MaterialIcons name="cloud-off" size={20} color={isDarkMode ? '#FCA5A5' : '#DC2626'} />
          </View>
          <Text className="flex-1 text-sm text-onSurface dark:text-[#E3F2FD]">{pesan}</Text>
        </View>
      </GlassCard>
    </View>
  );
}
