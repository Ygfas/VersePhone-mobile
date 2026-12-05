import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import RatingStars from "./RatingStars";
import { getApiBaseUrl } from "../lib/api";
import { useAuth, getAuthHeaders } from "../store/auth";
import { useThemeMode } from "../store/theme-store";
import { useVerseAlert } from "../hooks/useVerseAlert";

// Kartu ulasan produk: ringkasan rating, sebaran bintang, daftar ulasan,
// dan form untuk menulis/mengubah ulasan. Satu user = satu ulasan per produk.
export default function ProductReviews({ productId }) {
  const router = useRouter();
  const isDark = useThemeMode();
  const { user } = useAuth();
  const { alert } = useVerseAlert();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [komentar, setKomentar] = useState("");
  const [saving, setSaving] = useState(false);

  const base = getApiBaseUrl();
  const gelap = isDark;

  const muat = useCallback(async () => {
    if (!productId) return;
    try {
      const res = await fetch(`${base}/api/reviews/product?id=${productId}`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok) setData(json);
    } catch {
      // biarkan tampilan kosong kalau server belum terjangkau
    } finally {
      setLoading(false);
    }
  }, [base, productId]);

  useEffect(() => {
    muat();
  }, [muat]);

  const bukaForm = () => {
    if (!user) {
      alert("Login Diperlukan", "Masuk dulu untuk menulis ulasan produk ini.", [
        { text: "Batal", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/login") },
      ]);
      return;
    }
    const punyaSaya = data?.mine;
    setRating(punyaSaya?.rating || 0);
    setKomentar(punyaSaya?.komentar || "");
    setShowForm(true);
  };

  const kirim = async () => {
    if (!rating) {
      alert("Rating belum dipilih", "Pilih 1 sampai 5 bintang dulu ya.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${base}/api/reviews/product`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ id_produk: productId, rating, komentar }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan ulasan.");
      setShowForm(false);
      await muat();
      alert("Terima kasih", "Ulasan kamu sudah tersimpan.");
    } catch (error) {
      alert("Gagal menyimpan", error.message);
    } finally {
      setSaving(false);
    }
  };

  const ringkasan = data?.summary;
  const jumlah = ringkasan?.count || 0;
  const rata = ringkasan?.average || 0;

  return (
    <View className="mt-6">
      <Text className="text-lg text-onSurface dark:text-[#E3F2FD] font-bold mb-3">
        Rating & Ulasan
      </Text>

      {/* KARTU RINGKASAN — neumorph lembut, bukan kartu datar biasa */}
      <View
        className="rounded-[20px] p-4 border bg-[#F4F8FE] dark:bg-[#1E293B] border-white dark:border-[#334155]"
        style={{
          shadowColor: "#0D47A1",
          shadowOpacity: gelap ? 0 : 0.1,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 8 },
          elevation: gelap ? 0 : 4,
        }}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <View className="flex-row items-end" style={{ gap: 6 }}>
              <Text className="text-[34px] leading-[38px] font-extrabold text-onSurface dark:text-[#E3F2FD]">
                {jumlah > 0 ? rata.toFixed(1) : "—"}
              </Text>
              <Text className="text-xs text-outline dark:text-[#90CAF9] mb-1.5">/ 5</Text>
            </View>
            <RatingStars value={rata} size={15} className="mt-1" />
            <Text className="text-[11px] text-outline dark:text-[#9CA3AF] mt-1">
              {jumlah > 0 ? `${jumlah} ulasan pembeli` : "Belum ada ulasan"}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={bukaForm}
            className="px-4 py-2.5 rounded-full bg-primary items-center justify-center flex-row"
            style={{ gap: 6 }}
          >
            <MaterialIcons name="edit" size={14} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold">
              {data?.mine ? "Ubah Ulasan" : "Tulis Ulasan"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SEBARAN BINTANG */}
        {jumlah > 0 && (
          <View className="mt-4" style={{ gap: 6 }}>
            {[5, 4, 3, 2, 1].map((bintang) => {
              const isi = ringkasan?.distribution?.[bintang] || 0;
              const persen = jumlah > 0 ? (isi / jumlah) * 100 : 0;
              return (
                <View key={bintang} className="flex-row items-center" style={{ gap: 8 }}>
                  <Text className="text-[11px] w-3 text-outline dark:text-[#9CA3AF]">{bintang}</Text>
                  <MaterialIcons name="star" size={11} color="#F59E0B" />
                  <View className="flex-1 h-[6px] rounded-full bg-[#DCE7F5] dark:bg-[#0F172A] overflow-hidden">
                    <View
                      className="h-full rounded-full bg-[#F59E0B]"
                      style={{ width: `${persen}%`, opacity: persen > 0 ? 1 : 0 }}
                    />
                  </View>
                  <Text className="text-[11px] w-6 text-right text-outline dark:text-[#9CA3AF]">{isi}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* DAFTAR ULASAN */}
      <View className="mt-3 rounded-[20px] overflow-hidden border bg-white dark:bg-[#1E293B] border-white dark:border-[#334155]">
        {loading ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#2196F3" />
          </View>
        ) : (data?.reviews?.length || 0) === 0 ? (
          <View className="py-8 px-6 items-center">
            <MaterialIcons name="reviews" size={26} color={gelap ? "#90CAF9" : "#90CAF9"} />
            <Text className="text-sm text-onSurface dark:text-[#E3F2FD] font-medium mt-2">
              Belum ada ulasan
            </Text>
            <Text className="text-xs text-outline dark:text-[#9CA3AF] text-center mt-1">
              Punya produk ini? Bagikan pengalamanmu supaya pembeli lain terbantu.
            </Text>
          </View>
        ) : (
          data.reviews.map((item, index) => (
            <View
              key={item.id_review}
              className={`px-4 py-3.5 ${
                index === data.reviews.length - 1 ? "" : "border-b border-outlineVariant dark:border-[#334155]"
              }`}
            >
              <View className="flex-row items-center" style={{ gap: 10 }}>
                <View className="w-8 h-8 rounded-full bg-primaryContainer dark:bg-[#1E3A5F] items-center justify-center">
                  <Text className="text-xs font-bold text-onSurface dark:text-[#E3F2FD]">
                    {String(item.username || "P").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-onSurface dark:text-[#E3F2FD]">
                    {item.username || "Pengguna"}
                  </Text>
                  <View className="flex-row items-center mt-0.5" style={{ gap: 6 }}>
                    <RatingStars value={item.rating} size={11} />
                    <Text className="text-[11px] text-outline dark:text-[#9CA3AF]">
                      {new Date(item.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </Text>
                  </View>
                </View>
              </View>
              {!!item.komentar && (
                <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] mt-2 leading-5">
                  {item.komentar}
                </Text>
              )}
            </View>
          ))
        )}
      </View>

      {/* FORM ULASAN */}
      <Modal visible={showForm} transparent animationType="fade" onRequestClose={() => setShowForm(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <Pressable
            className="flex-1 bg-black/45 items-center justify-center px-6"
            onPress={() => setShowForm(false)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              className="w-full rounded-[24px] p-5 bg-white dark:bg-[#1E293B] border border-white dark:border-[#334155]"
              style={{
                shadowColor: "#0D47A1",
                shadowOpacity: 0.2,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 12 },
                elevation: 12,
              }}
            >
              <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD]">
                {data?.mine ? "Ubah ulasan" : "Tulis ulasan"}
              </Text>
              <Text className="text-xs text-outline dark:text-[#9CA3AF] mt-1">
                Seberapa puas kamu dengan produk ini?
              </Text>

              <View className="items-center mt-4">
                <RatingStars value={rating} size={34} editable onChange={setRating} />
                <Text className="text-[11px] text-outline dark:text-[#9CA3AF] mt-2">
                  {rating > 0 ? `${rating} dari 5 bintang` : "Ketuk bintang untuk menilai"}
                </Text>
              </View>

              <TextInput
                value={komentar}
                onChangeText={(t) => setKomentar(t.slice(0, 300))}
                placeholder="Ceritakan pengalamanmu (opsional)"
                placeholderTextColor={gelap ? "#9CA3AF" : "#79747E"}
                multiline
                className="mt-4 rounded-[14px] px-3 py-3 text-sm text-onSurface dark:text-[#E3F2FD] bg-[#F4F8FE] dark:bg-[#0F172A] border border-[#DCE7F5] dark:border-[#334155]"
                style={{ minHeight: 96, textAlignVertical: "top" }}
              />
              <Text className="text-[10px] text-outline dark:text-[#9CA3AF] text-right mt-1">
                {komentar.length}/300
              </Text>

              <View className="flex-row mt-3" style={{ gap: 10 }}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setShowForm(false)}
                  className="flex-1 py-3 rounded-full items-center bg-[#EAF1FA] dark:bg-[#0F172A]"
                >
                  <Text className="text-sm font-semibold text-onSurface dark:text-[#E3F2FD]">Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={kirim}
                  disabled={saving}
                  className="flex-1 py-3 rounded-full items-center bg-primary"
                  style={{ opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-sm font-bold text-white">Simpan</Text>
                  )}
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
