import React from 'react';
import { View, ScrollView } from 'react-native';
import Text from '../components/Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TopAppBar } from '../components/TopAppBar';
import GlassCard from '../components/GlassCard';
import { useThemeMode } from '../store/theme-store';
import { T, useTranslatedText } from '../store/language-store';
import { PAYMENT_METHODS, PAYMENT_GROUPS } from '../lib/payment-methods';

// Halaman informasi metode pembayaran — bukan pintu masuk checkout.
// Daftarnya sama persis dengan pilihan di checkout (lib/payment-methods.js).
export default function PaymentMethodsScreen() {
  const isDark = useThemeMode();
  const tIntro = useTranslatedText(
    'Semua pembayaran diproses aman lewat Midtrans, lalu diverifikasi admin VersePhone.'
  );
  const tLimitNote = useTranslatedText(
    'Batas Rp 5 juta berlaku untuk COD dan e-wallet. Transfer bank, kartu, dan Pay Later tidak dibatasi.'
  );
  const tMax = useTranslatedText('Maksimal Rp 5.000.000');

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Metode Pembayaran" leftIcon="arrow-back" />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Pengantar */}
        <GlassCard isDark={isDark} radius={20} contentStyle={{ padding: 16 }}>
          <View className="flex-row items-start gap-3">
            <View className="w-11 h-11 rounded-full bg-primary/10 items-center justify-center">
              <MaterialIcons name="verified-user" size={22} color="#2196F3" />
            </View>
            <Text className="flex-1 text-xs leading-5 text-onSurfaceVariant dark:text-[#90CAF9]">
              {tIntro}
            </Text>
          </View>
        </GlassCard>

        {PAYMENT_GROUPS.map((group) => {
          const methods = PAYMENT_METHODS.filter((m) => m.group === group);
          if (methods.length === 0) return null;

          return (
            <View key={group} className="mt-5">
              <Text className="px-1 mb-2 text-base font-bold text-onSurface dark:text-[#E3F2FD]">
                <T>{group}</T>
              </Text>

              <GlassCard isDark={isDark} radius={20} contentStyle={{ padding: 4 }}>
                {methods.map((method, index) => (
                  <View
                    key={method.id}
                    className={`flex-row items-start px-4 py-3.5 ${
                      index < methods.length - 1
                        ? 'border-b border-outlineVariant dark:border-[#334155]'
                        : ''
                    }`}
                  >
                    <View className="w-10 h-10 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center mr-3">
                      <MaterialIcons name={method.icon} size={20} color={isDark ? '#90CAF9' : '#0D47A1'} />
                    </View>

                    <View className="flex-1">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">
                          <T>{method.name}</T>
                        </Text>
                        {method.limit ? (
                          <View className="bg-amber-100 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
                            <Text className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                              {tMax}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="text-[11px] leading-4 text-onSurfaceVariant dark:text-[#90CAF9] mt-1">
                        <T>{method.desc}</T>
                      </Text>
                      {method.cod ? (
                        <Text className="text-[11px] leading-4 text-primary dark:text-[#90CAF9] mt-1.5 font-semibold">
                          <T>Tidak perlu transfer sekarang. Pesanan dibuat dengan status Pending dan admin mengonfirmasi sebelum barang dikirim.</T>
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </GlassCard>
            </View>
          );
        })}

        <Text className="mt-5 px-1 text-[11px] leading-5 text-onSurfaceVariant dark:text-[#90CAF9]">
          {tLimitNote}
        </Text>
      </ScrollView>
    </View>
  );
}
