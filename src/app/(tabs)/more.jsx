import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Switch, Share, Modal, Pressable } from 'react-native';
import Text from '../../components/Text.jsx';
import { useRouter, useFocusEffect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { TopAppBar } from '../../components/TopAppBar';
import { useThemeMode, setDarkMode } from '../../store/theme-store';
import { T, useLanguage, setLanguage, useTranslatedText } from '../../store/language-store';
import { useAuth, logout, checkSession, getAuthHeaders } from '../../store/auth';
import { getApiBaseUrl } from '../../lib/api';
import { useVerseAlert } from '../../hooks/useVerseAlert';


import { Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

// --- ROW MENU SETTINGS ---
function SettingsRow({ icon, title, value, onPress, right, isLast = false }) {
  const isDark = useThemeMode();
  const tTitle = useTranslatedText(title);
  const tValue = useTranslatedText(value);
  const borderClass = isLast ? '' : 'border-b border-outlineVariant dark:border-[#334155]';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className={`flex-row items-center px-4 py-3.5 bg-transparent ${borderClass}`}
    >
      <View className="w-10 h-10 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center mr-3">
        <MaterialIcons name={icon} size={22} color={isDark ? "#90CAF9" : "#0D47A1"} />
      </View>

      <Text className="flex-1 text-[15px] text-onSurface dark:text-[#E3F2FD]">{tTitle}</Text>

      {tValue && (
        <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mr-1">{tValue}</Text>
      )}

      {right ? (
        right
      ) : (
        <MaterialIcons name="chevron-right" size={22} color={isDark ? "#9CA3AF" : "#80756C"} />
      )}
    </TouchableOpacity>
  );
}

// --- SECTION CARD ---
function SettingsSection({ title, children }) {
  const tTitle = useTranslatedText(title);
  return (
    <View className="mb-4">
      <Text className="px-1 mb-2 text-base font-bold text-onSurface dark:text-[#E3F2FD]">{tTitle}</Text>
      <View className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] overflow-hidden shadow-sm elevation-1">
        {children}
      </View>
    </View>
  );
}

export default function More() {
  const router = useRouter();
  const isDarkMode = useThemeMode();
  const { alert } = useVerseAlert();
  const lang = useLanguage();
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showLangModal, setShowLangModal] = useState(false);
  const tHello = useTranslatedText('Halo, Pengunjung!');
  const tSub = useTranslatedText('Masuk untuk akses pesanan & fitur lengkap');
  const tLogin = useTranslatedText('Masuk');
  const tRegister = useTranslatedText('Daftar');
  const tPilihBahasa = useTranslatedText('Pilih Bahasa');
  const tLogoutTitle = useTranslatedText('Keluar dari akun?');
  const tLogoutBody = useTranslatedText('Kamu perlu masuk lagi untuk melihat riwayat pesanan dan wishlist.');
  const tCancel = useTranslatedText('Batal');
  const tLogout = useTranslatedText('Keluar');
  const tShareMsg = useTranslatedText('Temukan smartphone impianmu dengan harga terbaik di VersePhone! Unduh sekarang: https://versephone.com/download');
  const tShareTitle = useTranslatedText('Bagikan VersePhone');
  const tVersion = useTranslatedText('Versi 1.0.0');

  useEffect(() => {
    checkSession();
  }, []);

  // Jumlah notifikasi belum dibaca, disegarkan tiap kali halaman Akun dibuka
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const loadUnread = async () => {
        if (!user) {
          setUnreadCount(0);
          return;
        }
        try {
          const endpoint =
            String(user.role || '').toLowerCase() === 'admin'
              ? '/api/dashboard/notifications?structured=1'
              : '/api/notifications';
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6000);
          const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
            headers: getAuthHeaders(),
            signal: controller.signal,
          });
          clearTimeout(timeout);
          const data = await res.json();
          if (alive && res.ok) setUnreadCount(Number(data.unreadCount || 0));
        } catch {
          // biarkan angka terakhir saat offline
        }
      };
      loadUnread();
      return () => {
        alive = false;
      };
    }, [user])
  );

  const photoUri = user?.foto_profile
    ? /^https?:\/\//.test(user.foto_profile)
      ? user.foto_profile
      : `${getApiBaseUrl()}${user.foto_profile}`
    : null;

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Akun" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      >
        {/* BANNER PROFIL / LOGIN */}
        {user ? (
          <View className="bg-primary rounded-[16px] p-5 shadow-sm elevation-2 mb-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-2">
                <View className="w-14 h-14 rounded-full bg-white dark:bg-[#1E293B] items-center justify-center mr-4 overflow-hidden">
                  {photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <MaterialIcons name="person" size={30} color="#2196F3" />
                  )}
                </View>
                <View className="flex-1">
                  <Text className="text-white text-lg font-bold" numberOfLines={1}>
                    {user.username || user.name || 'User'}
                  </Text>
                  <Text className="text-white/85 text-xs mt-1" numberOfLines={1}>
                    {user.email || 'email@example.com'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() =>
                  alert(
                    tLogoutTitle,
                    tLogoutBody,
                    [
                      { text: tCancel, style: 'cancel' },
                      { text: tLogout, variant: 'primary', onPress: () => logout() },
                    ]
                  )
                }
                activeOpacity={0.8}
                className="bg-white/20 border border-white/40 px-3 py-2 rounded-full flex-row items-center"
              >
                <MaterialIcons name="logout" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text className="text-white font-bold text-xs">{tLogout}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View className="bg-primary rounded-[20px] p-5 shadow-sm elevation-2 mb-4">
            <View className="flex-row items-center">
              <View className="w-14 h-14 rounded-full bg-white dark:bg-[#1E293B] items-center justify-center mr-4">
                <MaterialIcons name="person" size={30} color="#2196F3" />
              </View>
              <View className="flex-1">
                <Text className="text-white text-lg font-bold">{tHello}</Text>
                <Text className="text-white/85 text-xs mt-1">
                  {tSub}
                </Text>
              </View>
            </View>

            <View className="flex-row gap-2 mt-5">
              <TouchableOpacity
                onPress={() => router.push('/login')}
                activeOpacity={0.8}
                className="flex-1 bg-white dark:bg-[#1E293B] rounded-full h-11 items-center justify-center"
              >
                <Text className="text-primary dark:text-[#90CAF9] font-bold text-sm">{tLogin}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/signup')}
                activeOpacity={0.8}
                className="flex-1 border border-white/70 rounded-full h-11 items-center justify-center"
              >
                <Text className="text-white font-bold text-sm">{tRegister}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* BANNER ADMIN (jika role admin sedang melihat halaman user) */}
        {String(user?.role || '').toLowerCase() === 'admin' && (
          <SettingsSection title="Mode Pengelola">
            <SettingsRow
              icon="admin-panel-settings"
              title="Buka Dashboard Admin"
              value="Kelola toko"
              onPress={() => router.replace('/(admin)/overview')}
              isLast
            />
          </SettingsSection>
        )}

        {/* AKUN SAYA */}
        {user && (
          <SettingsSection title="Akun Saya">
            <SettingsRow
              icon="edit"
              title="Edit Profil"
              value="Username & No. HP"
              onPress={() => router.push('/edit-profil')}
            />
            <SettingsRow
              icon="notifications"
              title="Notifikasi"
              onPress={() => router.push('/notifikasi')}
              right={
                unreadCount > 0 ? (
                  <View className="min-w-[24px] h-6 px-1.5 rounded-full bg-primary items-center justify-center">
                    <Text className="text-white text-[11px] font-bold">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                ) : undefined
              }
              isLast
            />
          </SettingsSection>
        )}

        {/* PESANAN */}
        <SettingsSection title="Pesanan">
          <SettingsRow
            icon="receipt-long"
            title="Riwayat Pesanan"
            onPress={() => router.navigate('/history')}
          />
          <SettingsRow
            icon="favorite-border"
            title="Wishlist"
            onPress={() => router.navigate('/wishlist')}
          />
          <SettingsRow
            icon="local-offer"
            title="Voucher & Promo"
            onPress={() => router.push('/voucher')}
          />
          <SettingsRow
            icon="credit-card"
            title="Metode Pembayaran"
            onPress={() => router.push('/payment')}
            isLast
          />
        </SettingsSection>

        {/* PREFERENSI */}
        <SettingsSection title="Preferensi">
          <SettingsRow
            icon="dark-mode"
            title="Mode Gelap"
            right={
              <Switch
                value={isDarkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: '#90CAF9', true: '#2196F3' }}
                thumbColor="#FFFFFF"
              />
            }
          />
          <SettingsRow
            icon="language"
            title="Bahasa"
            value={lang === 'en' ? 'English' : 'Indonesia'}
            onPress={() => setShowLangModal(true)}
            isLast
          />
        </SettingsSection>

        {/* LAINNYA */}
        <SettingsSection title="Lainnya">
          <SettingsRow icon="location-on" title="Alamat Pengiriman" onPress={() => router.push('/alamat-pengiriman')} />
          <SettingsRow icon="help-outline" title="Pusat Bantuan" onPress={() => router.push('/pusat-bantuan')} />
          <SettingsRow icon="support-agent" title="Hubungi Kami" onPress={() => router.push('/hubungi-kami')} />
          <SettingsRow icon="info-outline" title="Tentang Aplikasi" onPress={() => router.push('/tentang-aplikasi')} />
          <SettingsRow
            icon="star-border"
            title="Beri Rating Aplikasi"
            onPress={() => router.push('/rating-aplikasi')}
          />
          <SettingsRow
            icon="share"
            title="Bagikan Aplikasi"
            onPress={async () => {
              try {
                await Share.share({
                  message: tShareMsg,
                  title: tShareTitle,
                });
              } catch {
                // ponytail: abaikan share dismiss / error minor
              }
            }}
            isLast
          />
        </SettingsSection>

        <Text className="text-center text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-2">
          {tVersion}
        </Text>
      </ScrollView>

      {/* PILIH BAHASA */}
      <Modal
        visible={showLangModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLangModal(false)}
      >
        <Pressable
          onPress={() => setShowLangModal(false)}
          className="flex-1 bg-black/50 justify-end"
        >
          <Pressable
            onPress={() => {}}
            style={{ paddingBottom: 28 }}
            className="bg-surface dark:bg-[#1E293B] rounded-t-[24px] px-5 pt-5"
          >
            <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mb-2">
              {tPilihBahasa}
            </Text>
            {[
              { id: 'id', label: 'Indonesia', desc: 'Bahasa Indonesia' },
              { id: 'en', label: 'English', desc: 'English (US)' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => {
                  setLanguage(opt.id);
                  setShowLangModal(false);
                }}
                activeOpacity={0.8}
                className="flex-row items-center py-3.5 border-b border-outlineVariant dark:border-[#334155]"
              >
                <View className="flex-1">
                  <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">
                    {opt.label}
                  </Text>
                  <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-0.5">
                    {opt.desc}
                  </Text>
                </View>
                {lang === opt.id ? (
                  <MaterialIcons name="check-circle" size={20} color="#2196F3" />
                ) : null}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
