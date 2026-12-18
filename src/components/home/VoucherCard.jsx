import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Text from '../Text.jsx';
import GlassCard from '../GlassCard';
import { voucherJenis, voucherNominal, voucherSyaratRingkas } from '../../lib/voucher';
import { tr } from '../../store/language-store';

// Kartu voucher ringkas untuk strip di beranda.
// Struktur tetap (badge jenis → nominal → kode + syarat) supaya tinggi semua
// kartu seragam dan tidak ada label yang terulang (mis. "Gratis Ongkir" 2x).
export default function VoucherCard({ voucher, isDark, onPress }) {
  const jenis = voucherJenis(voucher);
  return (
    <GlassCard isDark={isDark} radius={16} style={{ width: 204 }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`${jenis} ${voucher.kode}`}
        className="p-4"
        style={{ minHeight: 152 }}
      >
        <View className="flex-row items-center justify-between">
          <View className="px-2 py-0.5 rounded-full bg-primary/10 dark:bg-[#1E3A5F]">
            <Text className="text-[10px] font-bold uppercase text-primary dark:text-[#90CAF9]">
              {jenis}
            </Text>
          </View>
          {voucher.reset_harian ? (
            <Text className="text-[10px] font-semibold text-outline dark:text-[#90CAF9]">
              {tr('Harian')}
            </Text>
          ) : null}
        </View>

        <Text
          className="text-2xl font-black text-onSurface dark:text-[#E3F2FD] mt-2"
          numberOfLines={1}
        >
          {voucherNominal(voucher)}
        </Text>

        <View className="mt-auto pt-3">
          <View className="self-start rounded-[8px] border border-dashed border-primary dark:border-[#90CAF9] px-2 py-1">
            <Text
              translate={false}
              className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]"
              style={{ letterSpacing: 1.2 }}
              numberOfLines={1}
            >
              {voucher.kode}
            </Text>
          </View>
          <Text
            translate={false}
            className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-2 leading-4"
            numberOfLines={2}
          >
            {voucherSyaratRingkas(voucher)}
          </Text>
        </View>
      </TouchableOpacity>
    </GlassCard>
  );
}
