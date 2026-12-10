import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform} from 'react-native';
import Text from '../../components/Text.jsx';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { AdminShell } from '../../components/admin/AdminShell';
import { SkeletonCardList, ConfirmDialog } from '../../components/admin/AdminStates';
import { useAdminTokens } from '../../theme/tokens';
import { adminFetch, resolveMediaUrl } from '../../lib/admin-api';
import { estimateReadingStats } from '../../lib/format';
import { showAdminToast } from '../../store/admin-toast';

const DRAFT_KEY = '@versephone_article_draft_v1';

function SimpleMarkdownPreview({ content, colors, typography, spacing }) {
  const lines = String(content || '').split('\n');
  return (
    <View style={{ gap: spacing.sm }}>
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <View key={i} style={{ height: 6 }} />;
        if (t.startsWith('## ')) {
          return (
            <Text key={i} style={[typography.h2, { color: colors.text, marginTop: 4 }]}>
              {t.slice(3)}
            </Text>
          );
        }
        if (t.startsWith('# ')) {
          return (
            <Text key={i} style={[typography.h1, { color: colors.text, marginTop: 4 }]}>
              {t.slice(2)}
            </Text>
          );
        }
        if (t.startsWith('> ')) {
          return (
            <View
              key={i}
              style={{
                borderLeftWidth: 3,
                borderColor: colors.accent,
                paddingLeft: spacing.md,
                paddingVertical: 4,
              }}
            >
              <Text style={[typography.body, { color: colors.textSecondary, fontStyle: 'italic' }]}>
                {t.slice(2)}
              </Text>
            </View>
          );
        }
        if (t.startsWith('- ')) {
          return (
            <Text key={i} style={[typography.body, { color: colors.text }]}>
              • {t.slice(2)}
            </Text>
          );
        }
        return (
          <Text key={i} style={[typography.body, { color: colors.text, lineHeight: 22 }]}>
            {t.replace(/\*\*(.*?)\*\*/g, '$1')}
          </Text>
        );
      })}
    </View>
  );
}

export default function AddEditArtikel() {
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);
  const router = useRouter();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [judul, setJudul] = useState('');
  const [sumber, setSumber] = useState('versephone.id');
  const [konten, setKonten] = useState('');
  const [initialImageUrl, setInitialImageUrl] = useState(null);
  const [pickedImage, setPickedImage] = useState(null);

  const [mode, setMode] = useState('write'); // write | preview
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDraft, setPendingDraft] = useState(null);

  useEffect(() => {
    let active = true;
    if (isEdit) {
      adminFetch(`/api/dashboard/artikel/${id}`)
        .then((res) => {
          if (!active) return;
          setJudul(res.judul || '');
          setSumber(res.sumber || '');
          setKonten(res.konten || '');
          setInitialImageUrl(res.imageUrl || null);
        })
        .catch((err) => {
          showAdminToast({ type: 'error', title: 'Gagal memuat artikel', message: err.message });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      AsyncStorage.getItem(DRAFT_KEY)
        .then((raw) => {
          if (!active || !raw) return;
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.judul || parsed.konten)) {
            setPendingDraft(parsed);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  // Auto-save draft lokal setiap 5 detik untuk artikel baru
  useEffect(() => {
    if (isEdit) return undefined;
    const timer = setInterval(() => {
      if (judul.trim() || konten.trim()) {
        AsyncStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ judul, sumber, konten, updatedAt: Date.now() })
        ).catch(() => {});
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [isEdit, judul, sumber, konten]);

  const pickCover = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAdminToast({ type: 'error', title: 'Izin ditolak', message: 'Aktifkan izin galeri untuk memilih sampul.' });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      setPickedImage(res.assets[0]);
    }
  };

  const appendSnippet = (snippet) => {
    setKonten((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const handleSubmit = async () => {
    if (judul.trim().length < 3) {
      showAdminToast({ type: 'error', title: 'Judul terlalu pendek', message: 'Judul minimal 3 karakter.' });
      return;
    }
    if (konten.trim().length < 20) {
      showAdminToast({ type: 'error', title: 'Konten terlalu pendek', message: 'Isi artikel minimal 20 karakter.' });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('judul', judul.trim());
      fd.append('konten', konten.trim());
      fd.append('sumber', sumber.trim() || 'versephone.id');

      if (pickedImage) {
        if (Platform.OS === 'web' && pickedImage.file) {
          fd.append('gambar_artikel', pickedImage.file);
        } else {
          const uri = pickedImage.uri;
          const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
          fd.append('gambar_artikel', {
            uri,
            name: `artikel-${Date.now()}.${ext}`,
            type: pickedImage.mimeType || 'image/jpeg',
          });
        }
      }

      await adminFetch(isEdit ? `/api/dashboard/artikel/${id}` : '/api/dashboard/artikel', {
        method: isEdit ? 'PUT' : 'POST',
        body: fd,
      });

      if (!isEdit) {
        await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
      }

      showAdminToast({
        type: 'success',
        title: isEdit ? 'Artikel diperbarui' : 'Artikel diterbitkan',
      });
      router.back();
    } catch (err) {
      showAdminToast({ type: 'error', title: 'Gagal menyimpan artikel', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const previewUri = pickedImage?.uri || resolveMediaUrl(initialImageUrl);
  const stats = estimateReadingStats(konten);

  return (
    <AdminShell
      title={isEdit ? 'Ubah Artikel' : 'Tulis Artikel'}
      subtitle={`${stats.words} kata · ${stats.minutes} mnt baca`}
      showBack
    >
      {loading ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonCardList count={3} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 48 }}
        >
          {/* Gambar Sampul */}
          <TouchableOpacity
            onPress={pickCover}
            accessibilityRole="button"
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              padding: spacing.md,
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            {previewUri ? (
              <Image
                source={{ uri: previewUri }}
                style={{ width: '100%', height: 160, borderRadius: radius.sm }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: '100%',
                  height: 120,
                  borderRadius: radius.sm,
                  backgroundColor: colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="add-photo-alternate" size={32} color={colors.textMuted} />
                <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                  Pilih Gambar Sampul
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TextInput
            value={judul}
            onChangeText={setJudul}
            placeholder="Judul Artikel *"
            placeholderTextColor={colors.textMuted}
            style={[
              typography.h2,
              {
                minHeight: 48,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.md,
                color: colors.text,
              },
            ]}
          />

          <TextInput
            value={sumber}
            onChangeText={setSumber}
            placeholder="Sumber / Domain (mis. tekno.kompas.com)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            style={[
              typography.body,
              {
                minHeight: 44,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.md,
                color: colors.text,
              },
            ]}
          />

          {/* Tab Tulis / Pratinjau */}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {[
              { key: 'write', label: 'Tulis' },
              { key: 'preview', label: 'Pratinjau' },
            ].map((t) => {
              const active = mode === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setMode(t.key)}
                  style={{
                    flex: 1,
                    minHeight: 40,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: active ? colors.accent : colors.border,
                    backgroundColor: active ? colors.accentSoft : colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: active ? colors.accentText : colors.textSecondary, fontWeight: '700' },
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {mode === 'write' ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.md,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  gap: spacing.xs,
                }}
              >
                {[
                  { label: 'H2', snippet: '## Subjudul' },
                  { label: 'Tebal', snippet: '**teks tebal**' },
                  { label: 'Daftar', snippet: '- Poin penting' },
                  { label: 'Kutipan', snippet: '> Kutipan' },
                ].map((tool) => (
                  <TouchableOpacity
                    key={tool.label}
                    onPress={() => appendSnippet(tool.snippet)}
                    style={{
                      minHeight: 34,
                      paddingHorizontal: spacing.sm,
                      borderRadius: radius.sm,
                      backgroundColor: colors.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
                      {tool.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                value={konten}
                onChangeText={setKonten}
                placeholder="Tulis isi artikel di sini... (mendukung format Markdown ringan)"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  typography.body,
                  {
                    minHeight: 220,
                    padding: spacing.md,
                    color: colors.text,
                    textAlignVertical: 'top',
                  },
                ]}
              />
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.lg,
                minHeight: 220,
              }}
            >
              {konten.trim() ? (
                <SimpleMarkdownPreview
                  content={konten}
                  colors={colors}
                  typography={typography}
                  spacing={spacing}
                />
              ) : (
                <Text style={[typography.body, { color: colors.textMuted }]}>
                  Belum ada konten untuk dipratinjau.
                </Text>
              )}
            </View>
          )}

          <TouchableOpacity
            onPress={handleSubmit}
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
                {isEdit ? 'Simpan Perubahan' : 'Simpan Artikel'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      <ConfirmDialog
        visible={Boolean(pendingDraft)}
        title="Pulihkan Draft Tersimpan?"
        message={`Ditemukan draft artikel "${pendingDraft?.judul || 'Tanpa judul'}" yang belum disimpan.`}
        confirmLabel="Pulihkan"
        cancelLabel="Buang Draft"
        onConfirm={() => {
          if (pendingDraft) {
            setJudul(pendingDraft.judul || '');
            setSumber(pendingDraft.sumber || 'versephone.id');
            setKonten(pendingDraft.konten || '');
          }
          setPendingDraft(null);
        }}
        onCancel={() => {
          AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
          setPendingDraft(null);
        }}
      />
    </AdminShell>
  );
}
