import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import Text from '../components/Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { TopAppBar } from '../components/TopAppBar';
import GlassCard from '../components/GlassCard';
import { useThemeMode } from '../store/theme-store';
import { tr, useLanguage } from '../store/language-store';
import { getApiBaseUrl, pesanErrorStatus } from '../lib/api';
import { formatIdr, formatDateShortId } from '../lib/format';

function labelVoucher(v) {
  if (v.tipe === 'persen') return `${v.nilai}%`;
  if (v.tipe === 'ongkir') return tr('Gratis Ongkir');
  return formatIdr(v.nilai);
}

// Syarat disusun dari potongan yang sudah diterjemahkan (bukan template utuh)
// supaya bahasa Inggris tidak jatuh ke MyMemory.
function syaratVoucher(v) {
  const bagian = [];
  if (Number(v.min_belanja) > 0) bagian.push(`${tr('Min. belanja')} ${formatIdr(v.min_belanja)}`);
  if (v.maks_diskon) bagian.push(`${tr('Maks. potongan')} ${formatIdr(v.maks_diskon)}`);
  if (v.reset_harian) bagian.push(tr('Sekali per hari'));
  if (v.sisa_kuota != null) bagian.push(`${tr('Sisa')} ${v.sisa_kuota} ${tr('pemakaian')}`);
  if (v.berakhir) bagian.push(`${tr('Berlaku s/d')} ${formatDateShortId(v.berakhir)}`);
  return bagian;
}

export default function VoucherScreen() {
  const router = useRouter();
  const isDark = useThemeMode();
  useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState('');
  const copyTimer = useRef(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`${getApiBaseUrl()}/api/voucher?all=1`, { signal: controller.signal });
      clearTimeout(timeout);
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setItems(Array.isArray(data?.items) ? data.items : []);
        setError(null);
      } else {
        setError(pesanErrorStatus(res.status));
      }
    } catch {
      setError(pesanErrorStatus(0));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const salin = async (kode) => {
    try {
      await Clipboard.setStringAsync(kode);
      setCopied(kode);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(''), 1800);
    } catch {
      // abaikan gagal salin
    }
  };

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Voucher & Promo" leftIcon="arrow-back" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#2196F3" colors={['#2196F3']} />
        }
      >
        <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] mb-4 leading-5">
          Salin kode, lalu tempel di halaman checkout sebelum membayar.
        </Text>

        {loading ? (
          <View className="py-16 items-center">
            <ActivityIndicator color="#2196F3" />
          </View>
        ) : error ? (
          <GlassCard isDark={isDark} radius={18}>
            <View className="items-center px-4 py-6">
              <MaterialIcons name="cloud-off" size={28} color={isDark ? '#90CAF9' : '#2196F3'} />
              <Text className="text-sm text-center text-onSurface dark:text-[#E3F2FD] mt-2">{error}</Text>
              <TouchableOpacity
                onPress={() => {
                  setError(null);
                  setLoading(true);
                  load();
                }}
                activeOpacity={0.8}
                className="mt-4 bg-primary px-5 py-2.5 rounded-[12px]"
              >
                <Text className="text-white text-sm font-bold">Coba lagi</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard isDark={isDark} radius={20}>
            <View className="items-center px-6 py-10">
              <View className="w-16 h-16 rounded-full items-center justify-center bg-surfaceContainerHigh dark:bg-[#1E3A5F]">
                <MaterialIcons name="local-offer" size={30} color={isDark ? '#90CAF9' : '#2196F3'} />
              </View>
              <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mt-4 text-center">
                Belum ada voucher aktif sekarang.
              </Text>
              <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-1 text-center">
                Cek lagi nanti atau lihat promo di beranda.
              </Text>
            </View>
          </GlassCard>
        ) : (
          items.map((v) => {
            const syarat = syaratVoucher(v);
            const disalin = copied === v.kode;
            return (
              <GlassCard key={v.kode} isDark={isDark} radius={20} style={{ marginBottom: 12 }}>
                <View className="p-4">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-[11px] font-bold uppercase text-primary dark:text-[#90CAF9]">
                      {v.tipe === 'ongkir' ? 'Gratis Ongkir' : 'Potongan'}
                    </Text>
                    {v.reset_harian ? (
                      <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9]">Harian</Text>
                    ) : null}
                  </View>

                  <Text className="text-2xl font-black text-onSurface dark:text-[#E3F2FD]">
                    {labelVoucher(v)}
                  </Text>

                  <View className="flex-row items-center gap-2 mt-3">
                    <View className="flex-1 rounded-[12px] border border-dashed border-primary dark:border-[#90CAF9] bg-surfaceContainerLow dark:bg-[#0F172A] py-2.5 px-3 items-center">
                      <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]" style={{ letterSpacing: 2 }}>
                        {v.kode}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => salin(v.kode)}
                      activeOpacity={0.8}
                      className={`px-3 py-2.5 rounded-[12px] flex-row items-center gap-1.5 ${disalin ? 'bg-emerald-600' : 'bg-primary'}`}
                    >
                      <MaterialIcons name={disalin ? 'check' : 'content-copy'} size={16} color="#FFFFFF" />
                      <Text className="text-white text-xs font-bold">{disalin ? 'Disalin' : 'Salin'}</Text>
                    </TouchableOpacity>
                  </View>

                  {syarat.length > 0 ? (
                    <Text translate={false} className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-2 leading-5">
                      {syarat.join(' · ')}
                    </Text>
                  ) : null}

                  <TouchableOpacity
                    onPress={() => router.push('/cart')}
                    activeOpacity={0.8}
                    className="flex-row items-center gap-1 mt-3 self-start"
                  >
                    <Text className="text-xs font-bold text-primary dark:text-[#90CAF9]">Pakai di Checkout</Text>
                    <MaterialIcons name="arrow-forward" size={14} color={isDark ? '#90CAF9' : '#2196F3'} />
                  </TouchableOpacity>
                </View>
              </GlassCard>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
