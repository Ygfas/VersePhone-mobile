import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';

export default function HubungiKamiScreen() {
  const isDark = useThemeMode();
  
  const contacts = [
    { title: 'WhatsApp CS', detail: '+62 823-3064-5822', icon: 'chat', url: 'https://wa.me/6282330645822' },
    { title: 'Email Support', detail: 'support@versephonevp.com', icon: 'email', url: 'mailto:support@versephonevp.com' },
    { title: 'Instagram', detail: '@', icon: 'camera-alt', url: '-' },
  ];

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Hubungi Kami" showBack />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-center text-onSurface dark:text-[#E3F2FD] mb-6 mt-4">
          Kami siap membantu kebutuhan Anda. Pilih layanan di bawah untuk terhubung langsung.
        </Text>
        
        {contacts.map((c, i) => (
          <TouchableOpacity
            key={i}
            activeOpacity={0.7}
            onPress={() => Linking.openURL(c.url)}
            className="bg-surfaceContainerLow dark:bg-[#1E293B] p-5 rounded-[20px] mb-4 flex-row items-center border border-outlineVariant dark:border-[#334155]"
          >
            <View className="w-12 h-12 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center mr-4">
              <MaterialIcons name={c.icon} size={24} color={isDark ? "#90CAF9" : "#0D47A1"} />
            </View>
            <View>
              <Text className="font-bold text-onSurface dark:text-[#E3F2FD]">{c.title}</Text>
              <Text className="text-sm text-primary dark:text-[#90CAF9]">{c.detail}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
