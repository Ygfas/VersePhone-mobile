import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform} from 'react-native';
import Text from '../Text.jsx';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAdminTokens } from '../../theme/tokens';
import { formatIdr, toIdr } from '../../lib/format';
import { resolveMediaUrl } from '../../lib/admin-api';

const RAM_OPTIONS = ['3', '4', '6', '8', '12', '16', '32'];

export function ProductForm({
  initialValues = {},
  initialImageUrl = null,
  submitLabel = 'Simpan Produk',
  submitting = false,
  onSubmit,
}) {
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [form, setForm] = useState({
    nama: initialValues.nama || '',
    jenis: initialValues.jenis || '',
    harga: initialValues.harga !== undefined && initialValues.harga !== null ? String(initialValues.harga) : '',
    stok: initialValues.stok !== undefined && initialValues.stok !== null ? String(initialValues.stok) : '0',
    RAM: String(initialValues.RAM || '8'),
    ROM: initialValues.ROM || '256 GB',
    SOC: initialValues.SOC || '',
    jaringan: initialValues.jaringan || '5G',
    warna: initialValues.warna || '',
    main_camera: initialValues.main_camera || '',
    selfie_camera: initialValues.selfie_camera || '',
    battery: initialValues.battery || '',
    charging: initialValues.charging || '',
    os: initialValues.os || 'Android',
    deskripsi: initialValues.deskripsi || '',
  });

  const [pickedImage, setPickedImage] = useState(null);
  const [errors, setErrors] = useState({});

  const setField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: null }));
    }
  };

  const pickImage = async (fromCamera = false) => {
    try {
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setErrors((prev) => ({
          ...prev,
          gambar: fromCamera ? 'Izin kamera diperlukan.' : 'Izin galeri diperlukan.',
        }));
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
          });

      if (!result.canceled && result.assets?.[0]) {
        setPickedImage(result.assets[0]);
        setErrors((prev) => ({ ...prev, gambar: null }));
      }
    } catch {
      setErrors((prev) => ({ ...prev, gambar: 'Gagal membuka pemilih gambar.' }));
    }
  };

  const handleSave = () => {
    const nextErrors = {};
    if (form.nama.trim().length < 2) nextErrors.nama = 'Nama brand minimal 2 karakter.';
    if (form.jenis.trim().length < 2) nextErrors.jenis = 'Model / tipe produk minimal 2 karakter.';
    const hargaNum = Number(form.harga.replace(',', '.'));
    if (!Number.isFinite(hargaNum) || hargaNum <= 0) {
      nextErrors.harga = 'Masukkan harga valid dalam juta (mis. 12.5 untuk Rp 12.500.000).';
    }
    const stokNum = parseInt(form.stok, 10);
    if (!Number.isInteger(stokNum) || stokNum < 0) {
      nextErrors.stok = 'Stok harus bilangan bulat 0 atau lebih.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const fd = new FormData();
    Object.entries({ ...form, harga: String(hargaNum), stok: String(stokNum) }).forEach(([k, v]) => {
      fd.append(k, String(v ?? '').trim());
    });

    if (pickedImage) {
      if (Platform.OS === 'web' && pickedImage.file) {
        fd.append('gambar', pickedImage.file);
      } else {
        const uri = pickedImage.uri;
        const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
        const mime = pickedImage.mimeType || (ext === 'png' ? 'image/png' : 'image/jpeg');
        fd.append('gambar', {
          uri,
          name: `produk-${Date.now()}.${ext}`,
          type: mime,
        });
      }
    }

    onSubmit(fd);
  };

  const previewUri = pickedImage?.uri || resolveMediaUrl(initialImageUrl);
  const hargaPreview = Number(form.harga.replace(',', '.'));

  const renderInput = (key, label, placeholder, opts = {}) => (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
        {label}
      </Text>
      <TextInput
        value={form[key]}
        onChangeText={(t) => setField(key, t)}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={opts.keyboardType || 'default'}
        style={[
          typography.body,
          {
            minHeight: 44,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: errors[key] ? colors.danger : colors.border,
            borderRadius: radius.sm,
            paddingHorizontal: spacing.md,
            color: colors.text,
          },
        ]}
      />
      {errors[key] ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: 4 }]}>
          {errors[key]}
        </Text>
      ) : null}
    </View>
  );

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }}
    >
      {/* Foto Produk */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.lg,
          marginBottom: spacing.lg,
          alignItems: 'center',
        }}
      >
        {previewUri ? (
          <Image
            source={{ uri: previewUri }}
            style={{ width: 120, height: 120, borderRadius: radius.sm, marginBottom: spacing.md }}
            contentFit="contain"
          />
        ) : (
          <View
            style={{
              width: 120,
              height: 120,
              borderRadius: radius.sm,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.md,
            }}
          >
            <MaterialIcons name="smartphone" size={36} color={colors.textMuted} />
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TouchableOpacity
            onPress={() => pickImage(false)}
            accessibilityRole="button"
            style={{
              minHeight: 44,
              paddingHorizontal: spacing.md,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
            }}
          >
            <MaterialIcons name="photo-library" size={18} color={colors.accentText} />
            <Text style={[typography.caption, { color: colors.accentText, fontWeight: '600' }]}>
              Pilih Galeri
            </Text>
          </TouchableOpacity>
          {Platform.OS !== 'web' ? (
            <TouchableOpacity
              onPress={() => pickImage(true)}
              accessibilityRole="button"
              style={{
                minHeight: 44,
                paddingHorizontal: spacing.md,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
              }}
            >
              <MaterialIcons name="photo-camera" size={18} color={colors.text} />
              <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
                Kamera
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {errors.gambar ? (
          <Text style={[typography.caption, { color: colors.danger, marginTop: spacing.xs }]}>
            {errors.gambar}
          </Text>
        ) : null}
      </View>

      {/* Informasi Utama */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.lg,
          marginBottom: spacing.lg,
        }}
      >
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.md }]}>
          Informasi Utama
        </Text>
        {renderInput('nama', 'Brand *', 'Contoh: Samsung, Apple, Xiaomi')}
        {renderInput('jenis', 'Model / Tipe *', 'Contoh: Samsung Galaxy S26 Ultra')}
        {renderInput('harga', 'Harga (dalam Juta IDR) *', 'Contoh: 21.5 untuk Rp 21.500.000', {
          keyboardType: 'decimal-pad',
        })}
        {Number.isFinite(hargaPreview) && hargaPreview > 0 ? (
          <Text
            style={[
              typography.caption,
              typography.tabular,
              { color: colors.accentText, marginTop: -8, marginBottom: spacing.md },
            ]}
          >
            Tampilan harga: {formatIdr(toIdr(hargaPreview))}
          </Text>
        ) : null}
        {renderInput('stok', 'Stok Awal *', 'Contoh: 25', { keyboardType: 'number-pad' })}
      </View>

      {/* Spesifikasi */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.lg,
          marginBottom: spacing.lg,
        }}
      >
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.md }]}>
          Spesifikasi Perangkat
        </Text>

        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          RAM (GB)
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md }}>
          {RAM_OPTIONS.map((ram) => {
            const active = form.RAM === ram;
            return (
              <TouchableOpacity
                key={ram}
                onPress={() => setField('RAM', ram)}
                style={{
                  minWidth: 48,
                  minHeight: 40,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.border,
                  backgroundColor: active ? colors.accentSoft : colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    typography.tabular,
                    { color: active ? colors.accentText : colors.text, fontWeight: '600' },
                  ]}
                >
                  {ram} GB
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {renderInput('ROM', 'Penyimpanan (ROM)', 'Contoh: 512 GB / 1 TB')}
        {renderInput('SOC', 'Prosesor (SoC)', 'Contoh: Snapdragon 8 Elite')}
        {renderInput('jaringan', 'Jaringan', 'Contoh: 5G / LTE')}
        {renderInput('warna', 'Pilihan Warna', 'Contoh: Titanium Black, Silver')}
        {renderInput('main_camera', 'Kamera Utama', 'Contoh: 200MP + 50MP + 12MP')}
        {renderInput('selfie_camera', 'Kamera Depan', 'Contoh: 32MP')}
        {renderInput('battery', 'Baterai', 'Contoh: 5000 mAh')}
        {renderInput('charging', 'Pengisian Daya', 'Contoh: 45W Fast Charging')}
        {renderInput('os', 'Sistem Operasi', 'Contoh: Android 16 / iOS 19')}
      </View>

      {/* Deskripsi Panjang */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: spacing.lg,
          marginBottom: spacing.lg,
        }}
      >
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
          Deskripsi Produk
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
          Teks panjang yang tampil di bagian Deskripsi Produk halaman detail. Kosongkan untuk memakai deskripsi otomatis dari spesifikasi.
        </Text>
        <TextInput
          value={form.deskripsi}
          onChangeText={(t) => setField('deskripsi', t)}
          placeholder="Tulis penjelasan lengkap produk di sini..."
          placeholderTextColor={colors.textMuted}
          multiline
          textAlignVertical="top"
          style={[
            typography.body,
            {
              minHeight: 150,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              color: colors.text,
            },
          ]}
        />
      </View>

      <TouchableOpacity
        onPress={handleSave}
        disabled={submitting}
        accessibilityRole="button"
        style={{
          minHeight: 48,
          borderRadius: radius.sm,
          backgroundColor: colors.accent,
          opacity: submitting ? 0.6 : 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {submitting ? (
          <ActivityIndicator size="small" color={colors.onAccent} />
        ) : (
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '700' }]}>
            {submitLabel}
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}
