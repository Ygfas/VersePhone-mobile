import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView} from 'react-native';
import Text from '../components/Text.jsx';
import TextInput from '../components/TextInput';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { TopAppBar } from '../components/TopAppBar';
import GlassCard from '../components/GlassCard';
import { useAuth, updateProfile, updateProfilePhoto, removeProfilePhoto, getAuthHeaders } from '../store/auth';
import { useThemeMode } from '../store/theme-store';
import { getApiBaseUrl } from '../lib/api';
import { useVerseAlert } from '../hooks/useVerseAlert';
import { tr } from '../store/language-store';

export default function EditProfil() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { user } = useAuth();
  const { alert } = useVerseAlert();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [username, setUsername] = useState('');
  const [noHp, setNoHp] = useState('');
  const [email, setEmail] = useState('');
  const [foto, setFoto] = useState('');

  const inputClass =
    'bg-surfaceContainerLow dark:bg-[#1E293B] px-4 py-3 rounded-[12px] text-sm text-onSurface dark:text-[#E3F2FD] border border-outlineVariant dark:border-[#334155]';
  const placeholderColor = isDark ? '#9CA3AF' : '#79747E';

  useEffect(() => {
    let alive = true;

    const loadProfile = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(`${getApiBaseUrl()}/api/profile`, {
          headers: getAuthHeaders(),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const data = await res.json();
        if (!alive) return;
        if (res.ok && data.user) {
          setUsername(data.user.username || '');
          setNoHp(data.user.no_hp || '');
          setEmail(data.user.email || '');
          setFoto(data.user.foto_profile || '');
        } else {
          setUsername(user.username || '');
          setEmail(user.email || '');
          setFoto(user.foto_profile || '');
        }
      } catch {
        if (!alive) return;
        setUsername(user.username || '');
        setEmail(user.email || '');
        setFoto(user.foto_profile || '');
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      alive = false;
    };
  }, [user]);

  const photoUri = foto
    ? /^https?:\/\//.test(foto)
      ? foto
      : `${getApiBaseUrl()}${foto}`
    : null;

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        alert('Izin Diperlukan', 'Izinkan akses galeri agar foto profil bisa diubah.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (result.canceled || !result.assets?.[0]) return;

      setUploadingPhoto(true);
      const res = await updateProfilePhoto(result.assets[0]);
      setUploadingPhoto(false);

      if (res.success) {
        setFoto(res.user?.foto_profile || '');
      } else {
        alert('Gagal Mengunggah', res.error || 'Foto profil gagal diunggah.');
      }
    } catch (error) {
      setUploadingPhoto(false);
      alert('Gagal Mengunggah', error.message || 'Tidak bisa membuka galeri.');
    }
  };

  const handleRemovePhoto = () => {
    alert('Hapus Foto Profil?', 'Foto profil akan dihapus dan diganti ikon default.', [
      { text: 'Batal' },
      {
        text: 'Hapus',
        onPress: async () => {
          setUploadingPhoto(true);
          const res = await removeProfilePhoto();
          setUploadingPhoto(false);
          if (res.success) {
            setFoto('');
          } else {
            alert('Gagal Menghapus', res.error || 'Foto profil gagal dihapus.');
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    const cleanUsername = username.trim();
    const cleanPhone = noHp.replace(/[\s-]/g, '');

    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(cleanUsername)) {
      alert('Username Tidak Valid', 'Username 3-30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.');
      return;
    }
    if (!/^[0-9]{9,13}$/.test(cleanPhone)) {
      alert('Nomor Telepon Tidak Valid', 'Nomor telepon harus 9-13 digit angka.');
      return;
    }

    setSaving(true);
    const result = await updateProfile({ username: cleanUsername, no_hp: cleanPhone });
    setSaving(false);

    if (result.success) {
      alert('Berhasil', 'Profil berhasil diperbarui.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } else {
      alert('Gagal Menyimpan', result.error || 'Terjadi kesalahan, coba lagi.');
    }
  };

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar title="Edit Profil" leftIcon="arrow-back" />

      {!user ? (
        <View className="flex-1 items-center justify-center px-8" style={{ paddingBottom: 100 }}>
          <View className="w-24 h-24 rounded-full bg-surfaceContainerHigh dark:bg-[#1E293B] items-center justify-center">
            <MaterialIcons name="lock" size={44} color="#2196F3" />
          </View>
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mt-5">Silakan Login</Text>
          <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] text-center mt-2 leading-5">
            Login untuk mengubah profil akun Anda.
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/login')}
            activeOpacity={0.8}
            className="mt-6 bg-primary px-6 py-3.5 rounded-[16px] shadow-md flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="login" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-base">Masuk</Text>
          </TouchableOpacity>
        </View>
      ) : loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#2196F3" />
          <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-3">Memuat profil...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior="padding"
        >
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Kartu identitas — neumorph x glassmorph, foto bisa diganti/dihapus */}
            <GlassCard
              isDark={isDark}
              radius={20}
              style={{ marginBottom: 24 }}
              contentStyle={{ padding: 16, alignItems: 'center' }}
            >
              <View className="w-24 h-24 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center overflow-hidden border-2 border-white/80 dark:border-[#334155]">
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <MaterialIcons name="person" size={52} color={isDark ? '#90CAF9' : '#0D47A1'} />
                )}
              </View>
              <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mt-3">
                {username || 'Pengguna'}
              </Text>
              <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-0.5">
                {email || 'email@example.com'}
              </Text>

              <View className="flex-row items-center gap-2 mt-3">
                <TouchableOpacity
                  onPress={pickPhoto}
                  disabled={uploadingPhoto}
                  activeOpacity={0.85}
                  className={`flex-row items-center gap-1.5 bg-primary px-4 py-2 rounded-full ${uploadingPhoto ? 'opacity-60' : ''}`}
                >
                  {uploadingPhoto ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <MaterialIcons name="photo-camera" size={16} color="#FFFFFF" />
                  )}
                  <Text className="text-white text-xs font-bold">Ganti Foto</Text>
                </TouchableOpacity>

                {photoUri ? (
                  <TouchableOpacity
                    onPress={handleRemovePhoto}
                    disabled={uploadingPhoto}
                    activeOpacity={0.85}
                    className="flex-row items-center gap-1.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-2 rounded-full"
                  >
                    <MaterialIcons name="delete-outline" size={16} color={isDark ? '#FDA4AF' : '#E11D48'} />
                    <Text className="text-rose-600 dark:text-rose-300 text-xs font-bold">Hapus</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </GlassCard>

            <Text className="px-1 mb-2 text-base font-bold text-onSurface dark:text-[#E3F2FD]">Data Akun</Text>

            <View className="bg-surfaceContainerLow dark:bg-[#1E293B] rounded-[20px] p-4 gap-4 shadow-sm elevation-1">
              <View>
                <Text className="text-xs font-semibold text-onSurfaceVariant dark:text-[#90CAF9] mb-1.5">
                  Username
                </Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder={tr('Masukkan username')}
                  placeholderTextColor={placeholderColor}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={30}
                  className={inputClass}
                />
                <Text className="text-[11px] text-outline dark:text-[#90CAF9]/70 mt-1.5">
                  3-30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.
                </Text>
              </View>

              <View>
                <Text className="text-xs font-semibold text-onSurfaceVariant dark:text-[#90CAF9] mb-1.5">
                  Nomor Telepon
                </Text>
                <TextInput
                  value={noHp}
                  onChangeText={(text) => setNoHp(text.replace(/[^0-9]/g, ''))}
                  placeholder={tr('Contoh: 081234567890')}
                  placeholderTextColor={placeholderColor}
                  keyboardType="phone-pad"
                  maxLength={13}
                  className={inputClass}
                />
              </View>

              <View>
                <Text className="text-xs font-semibold text-onSurfaceVariant dark:text-[#90CAF9] mb-1.5">
                  Email
                </Text>
                <View className="bg-surfaceContainerHigh dark:bg-[#0F172A] px-4 py-3 rounded-[12px] border border-outlineVariant dark:border-[#334155] flex-row items-center">
                  <MaterialIcons name="mail-outline" size={18} color={isDark ? '#9CA3AF' : '#80756C'} />
                  <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] ml-2 flex-1" numberOfLines={1}>
                    {email || '-'}
                  </Text>
                  <Text className="text-[10px] font-bold text-outline dark:text-[#90CAF9]/70 uppercase">
                    Tetap
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
              className={`mt-6 h-12 rounded-full items-center justify-center flex-row gap-2 shadow-md ${
                saving ? 'bg-primary/60' : 'bg-primary'
              }`}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <MaterialIcons name="check" size={18} color="#FFFFFF" />
              )}
              <Text className="text-white font-bold text-base">
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}
