import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  TouchableOpacity,
  View} from 'react-native';
import Text from '../components/Text.jsx';
import TextInput from '../components/TextInput';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { getApiBaseUrl } from '../lib/api';
import { hargaKeRupiah, resolveProductImage, slugify } from '../lib/product-map';
import { tr } from '../store/language-store';

const SPEC_ROWS = [
  { key: 'RAM', label: 'RAM', format: (v) => (v ? `${v} GB` : '-') },
  { key: 'ROM', label: 'Penyimpanan', format: (v) => v || '-' },
  { key: 'SOC', label: 'Prosesor', format: (v) => v || '-' },
  { key: 'main_camera', label: 'Kamera Belakang', format: (v) => v || '-' },
  { key: 'selfie_camera', label: 'Kamera Depan', format: (v) => v || '-' },
  { key: 'battery', label: 'Baterai', format: (v) => v || '-' },
  { key: 'charging', label: 'Charging', format: (v) => v || '-' },
  { key: 'os', label: 'Sistem Operasi', format: (v) => v || '-' },
  { key: 'jaringan', label: 'Jaringan', format: (v) => v || '-' },
  { key: 'warna', label: 'Warna', format: (v) => v || '-' },
];

const priceOf = (item) => hargaKeRupiah(item?.harga);
const rupiah = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

function specValue(item, key) {
  if (!item) return '-';
  if (key === 'RAM') return item.RAM ? `${item.RAM} GB` : '-';
  return item[key] ? String(item[key]) : '-';
}

function PhoneHeader({ item, placeholder, onPick, onClear, base, isDark }) {
  const cardBorder = isDark ? '#334155' : '#DCE7F5';
  const textMain = isDark ? '#E3F2FD' : '#0F172A';
  const textSub = isDark ? '#90CAF9' : '#4F453D';
  return (
    <View className="items-center" style={{ width: '48%' }}>
      {item ? (
        <>
          <View className="w-full h-28 rounded-[16px] bg-white items-center justify-center overflow-hidden border" style={{ borderColor: cardBorder }}>
            <Image
              source={{ uri: resolveProductImage(item.gambar, base, { fallbackId: item.id_produk }) }}
              resizeMode="contain"
              style={{ width: '90%', height: '90%' }}
            />
          </View>
          <Text numberOfLines={2} className="text-[12px] font-bold text-center mt-2" style={{ color: textMain }}>
            {item.jenis || item.nama}
          </Text>
          <Text numberOfLines={1} className="text-[10px] text-center mt-0.5" style={{ color: textSub }}>
            {item.nama}
          </Text>
          <Text className="text-[12px] font-extrabold text-primary dark:text-[#90CAF9] mt-1">
            {rupiah(priceOf(item))}
          </Text>
          {onClear ? (
            <TouchableOpacity onPress={onClear} className="mt-1.5 px-3 py-1 rounded-full bg-primaryContainer dark:bg-[#1E3A5F]">
              <Text className="text-[10px] font-bold" style={{ color: isDark ? '#E3F2FD' : '#0D47A1' }}>
                Ganti
              </Text>
            </TouchableOpacity>
          ) : null}
        </>
      ) : (
        <TouchableOpacity
          onPress={onPick}
          activeOpacity={0.85}
          className="w-full h-36 rounded-[16px] items-center justify-center border border-dashed"
          style={{ borderColor: isDark ? '#475569' : '#B9D4EE', backgroundColor: isDark ? 'rgba(30,41,59,0.5)' : '#F4F9FF' }}
        >
          <MaterialIcons name="add-circle-outline" size={28} color={isDark ? '#90CAF9' : '#1976D2'} />
          <Text className="text-[11px] font-bold mt-1.5" style={{ color: isDark ? '#90CAF9' : '#1976D2' }}>
            {placeholder}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function CompareScreen() {
  const isDark = useThemeMode();
  const router = useRouter();
  const params = useLocalSearchParams();
  const base = getApiBaseUrl();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [firstId, setFirstId] = useState(params.id ? String(params.id) : null);
  const [secondId, setSecondId] = useState(null);
  const [pickerFor, setPickerFor] = useState(null); // 'first' | 'second' | null
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${base}/api/product`);
        const data = await res.json().catch(() => null);
        if (!alive) return;
        if (!res.ok) throw new Error(data?.error || 'Gagal memuat produk.');
        setProducts(Array.isArray(data) ? data : []);
      } catch (e) {
        if (alive) setError(e.message || 'Gagal memuat produk.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [base]);

  const first = useMemo(
    () => products.find((p) => String(p.id_produk) === String(firstId)) || null,
    [products, firstId]
  );
  const second = useMemo(
    () => products.find((p) => String(p.id_produk) === String(secondId)) || null,
    [products, secondId]
  );

  const pickerItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const excludeId = pickerFor === 'first' ? secondId : firstId;
    return products
      .filter((p) => String(p.id_produk) !== String(excludeId))
      .filter((p) => !q || `${p.nama} ${p.jenis} ${p.ROM}`.toLowerCase().includes(q))
      .slice(0, 60);
  }, [products, query, pickerFor, firstId, secondId]);

  const choose = (id) => {
    if (pickerFor === 'first') setFirstId(String(id));
    else setSecondId(String(id));
    setPickerFor(null);
    setQuery('');
  };

  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const cardBorder = isDark ? '#334155' : '#DCE7F5';
  const textMain = isDark ? '#E3F2FD' : '#0F172A';
  const textSub = isDark ? '#90CAF9' : '#4F453D';

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Bandingkan HP" showBack />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View className="py-20 items-center">
            <ActivityIndicator size="large" color="#2196F3" />
            <Text className="text-xs mt-3" style={{ color: textSub }}>Memuat produk...</Text>
          </View>
        ) : error ? (
          <View className="py-20 items-center px-6">
            <MaterialIcons name="cloud-off" size={34} color={isDark ? '#64748B' : '#80756C'} />
            <Text className="text-sm font-bold mt-3 text-center" style={{ color: textMain }}>{error}</Text>
            <TouchableOpacity onPress={() => router.back()} className="mt-4 bg-primary px-6 py-2.5 rounded-full">
              <Text className="text-white font-bold text-xs">Kembali</Text>
            </TouchableOpacity>
          </View>
        ) : !first ? (
          <View className="py-20 items-center px-6">
            <MaterialIcons name="compare-arrows" size={36} color={isDark ? '#64748B' : '#80756C'} />
            <Text className="text-sm font-bold mt-3 text-center" style={{ color: textMain }}>
              Pilih HP pertama untuk dibandingkan
            </Text>
            <TouchableOpacity onPress={() => setPickerFor('first')} className="mt-4 bg-primary px-6 py-2.5 rounded-full">
              <Text className="text-white font-bold text-xs">Pilih HP</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Dua kolom produk */}
            <View className="flex-row justify-between">
              <PhoneHeader
                base={base}
                isDark={isDark}
                item={first}
                placeholder={tr('Pilih HP pertama')}
                onPick={() => setPickerFor('first')}
                onClear={second ? () => setPickerFor('first') : null}
              />
              <PhoneHeader
                base={base}
                isDark={isDark}
                item={second}
                placeholder={tr('Pilih HP kedua')}
                onPick={() => setPickerFor('second')}
                onClear={second ? () => setSecondId(null) : null}
              />
            </View>

            {second ? (
              <>
                {/* Tabel spesifikasi */}
                <View
                  className="mt-5 rounded-[20px] overflow-hidden border"
                  style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                >
                  <View className="flex-row px-3 py-2.5" style={{ backgroundColor: isDark ? '#0F172A' : '#EAF2FC' }}>
                    <Text className="flex-1 text-[10px] font-extrabold uppercase tracking-wide" style={{ color: textSub }}>
                      Spesifikasi
                    </Text>
                    <Text className="w-[38%] text-[10px] font-extrabold uppercase" style={{ color: textSub }}>
                      {String(first.jenis || first.nama).slice(0, 14)}
                    </Text>
                    <Text className="w-[38%] text-[10px] font-extrabold uppercase" style={{ color: textSub }}>
                      {String(second.jenis || second.nama).slice(0, 14)}
                    </Text>
                  </View>

                  {SPEC_ROWS.map((row, index) => {
                    const a = specValue(first, row.key);
                    const b = specValue(second, row.key);
                    const beda = a !== b;
                    return (
                      <View
                        key={row.key}
                        className={`flex-row px-3 py-2.5 ${
                          index === SPEC_ROWS.length - 1 ? '' : 'border-b border-outlineVariant dark:border-[#334155]'
                        }`}
                        style={beda ? { backgroundColor: isDark ? 'rgba(33,150,243,0.07)' : 'rgba(33,150,243,0.045)' } : null}
                      >
                        <Text className="flex-1 text-[11px] font-semibold" style={{ color: textSub }}>
                          {row.label}
                        </Text>
                        <Text className="w-[38%] text-[11px]" style={{ color: textMain }}>{a}</Text>
                        <Text className="w-[38%] text-[11px]" style={{ color: textMain }}>{b}</Text>
                      </View>
                    );
                  })}
                </View>

                {/* Aksi cepat */}
                <View className="flex-row mt-4" style={{ gap: 10 }}>
                  <TouchableOpacity
                    onPress={() => router.push(`/detail?slug=${slugify(first.jenis || first.nama)}`)}
                    activeOpacity={0.85}
                    className="flex-1 py-3 rounded-full items-center bg-primaryContainer dark:bg-[#1E3A5F]"
                  >
                    <Text className="text-[12px] font-bold" style={{ color: isDark ? '#90CAF9' : '#0D47A1' }}>
                      Lihat HP 1
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => router.push(`/detail?slug=${slugify(second.jenis || second.nama)}`)}
                    activeOpacity={0.85}
                    className="flex-1 py-3 rounded-full items-center bg-primary"
                  >
                    <Text className="text-[12px] font-bold text-white">Lihat HP 2</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View
                className="mt-5 rounded-[20px] p-4 border items-center"
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              >
                <Text className="text-[12px] text-center" style={{ color: textSub }}>
                  Pilih HP kedua untuk melihat perbandingan spesifikasi berdampingan.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Pilih produk */}
      <Modal visible={pickerFor !== null} transparent animationType="fade" onRequestClose={() => setPickerFor(null)}>
        <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(6,15,30,0.45)' }}>
          <TouchableOpacity activeOpacity={1} className="flex-1" onPress={() => setPickerFor(null)} />
          <View
            className="rounded-t-[24px] px-4 pt-4"
            style={{ backgroundColor: isDark ? '#16233A' : '#FFFFFF', maxHeight: '78%' }}
          >
            <View className="flex-row items-center mb-3">
              <Text className="flex-1 text-sm font-extrabold" style={{ color: textMain }}>
                Pilih HP {pickerFor === 'first' ? 'pertama' : 'kedua'}
              </Text>
              <TouchableOpacity onPress={() => setPickerFor(null)} style={{ padding: 6 }}>
                <MaterialIcons name="close" size={20} color={isDark ? '#E3F2FD' : '#0F172A'} />
              </TouchableOpacity>
            </View>
            <View
              className="flex-row items-center rounded-full px-3 mb-3"
              style={{ backgroundColor: isDark ? '#0F172A' : '#F4F9FF', height: 42 }}
            >
              <MaterialIcons name="search" size={18} color={isDark ? '#90CAF9' : '#80756C'} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={tr('Cari brand atau model...')}
                placeholderTextColor={isDark ? '#9CA3AF' : '#79747E'}
                className="flex-1 ml-2 text-xs"
                style={{ color: textMain }}
              />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
              {pickerItems.map((p) => (
                <TouchableOpacity
                  key={p.id_produk}
                  onPress={() => choose(p.id_produk)}
                  activeOpacity={0.8}
                  className="flex-row items-center py-2.5 border-b border-outlineVariant dark:border-[#334155]"
                >
                  <View className="w-11 h-11 rounded-[10px] bg-white items-center justify-center overflow-hidden border" style={{ borderColor: cardBorder }}>
                    <Image
                      source={{ uri: `${base}/api/product/image/${p.id_produk}` }}
                      resizeMode="contain"
                      style={{ width: '90%', height: '90%' }}
                    />
                  </View>
                  <View className="flex-1 ml-3">
                    <Text numberOfLines={1} className="text-[12px] font-bold" style={{ color: textMain }}>
                      {p.jenis || p.nama}
                    </Text>
                    <Text numberOfLines={1} className="text-[10px]" style={{ color: textSub }}>
                      {p.nama} · {p.RAM}GB/{p.ROM}
                    </Text>
                  </View>
                  <Text className="text-[11px] font-bold text-primary dark:text-[#90CAF9]">
                    {rupiah(priceOf(p))}
                  </Text>
                </TouchableOpacity>
              ))}
              {pickerItems.length === 0 && (
                <Text className="text-center text-[11px] py-6" style={{ color: textSub }}>
                  Tidak ada produk yang cocok.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
