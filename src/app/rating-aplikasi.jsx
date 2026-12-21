import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator} from 'react-native';
import Text from '../components/Text.jsx';
import TextInput from '../components/TextInput';
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { TopAppBar } from "../components/TopAppBar";
import RatingStars from "../components/RatingStars";
import { getApiBaseUrl } from "../lib/api";
import { useAuth, getAuthHeaders } from "../store/auth";
import { tr } from "../store/language-store";
import { useThemeMode } from "../store/theme-store";
import { useVerseAlert } from "../hooks/useVerseAlert";

export default function RatingAplikasi() {
  const router = useRouter();
  const isDark = useThemeMode();
  const { user } = useAuth();
  const { alert } = useVerseAlert();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [komentar, setKomentar] = useState("");
  const [saving, setSaving] = useState(false);

  const base = getApiBaseUrl();

  const muat = useCallback(async () => {
    try {
      const res = await fetch(`${base}/api/reviews/app`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (json.mine) {
          setRating(json.mine.rating || 0);
          setKomentar(json.mine.komentar || "");
        }
      }
    } catch {
      // biarkan kosong kalau server belum terjangkau
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    muat();
  }, [muat]);

  const kirim = async () => {
    if (!user) {
      alert("Login Diperlukan", "Masuk dulu untuk menilai aplikasi ini.", [
        { text: "Batal", style: "cancel" },
        { text: "Masuk", onPress: () => router.push("/login") },
      ]);
      return;
    }
    if (!rating) {
      alert("Rating belum dipilih", "Pilih 1 sampai 5 bintang dulu ya.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${base}/api/reviews/app`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ rating, komentar }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan penilaian.");
      await muat();
      alert("Terima kasih", "Penilaian kamu sudah tersimpan.");
    } catch (error) {
      alert("Gagal menyimpan", error.message);
    } finally {
      setSaving(false);
    }
  };

  const hapus = () => {
    if (!data?.mine) return;
    alert("Hapus Penilaian", "Penilaian dan komentar kamu untuk aplikasi ini akan dihapus.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        variant: "primary",
        onPress: async () => {
          try {
            const res = await fetch(`${base}/api/reviews/app`, {
              method: "DELETE",
              headers: getAuthHeaders(),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || "Gagal menghapus penilaian.");
            setRating(0);
            setKomentar("");
            await muat();
            alert("Penilaian dihapus", json.message || "Penilaian kamu sudah dihapus.");
          } catch (error) {
            alert("Gagal menghapus", error.message);
          }
        },
      },
    ]);
  };

  const ringkasan = data?.summary;

  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A]">
      <TopAppBar leftIcon="arrow-back" onLeftPress={() => router.back()} title="Rating Aplikasi" />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* KARTU APLIKASI — glass di atas neumorph */}
        <View
          className="rounded-[24px] p-5 border bg-[#F4F8FE] dark:bg-[#1E293B] border-white dark:border-[#334155] items-center"
          style={{
            shadowColor: "#0D47A1",
            shadowOpacity: isDark ? 0 : 0.12,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 10 },
            elevation: isDark ? 0 : 5,
          }}
        >
          <View className="w-16 h-16 rounded-[18px] overflow-hidden bg-white items-center justify-center border border-white">
            <Image
              source={require("../../assets/images/logo-app.png")}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          </View>
          <Text className="text-base font-bold text-onSurface dark:text-[#E3F2FD] mt-3">
            VersePhone
          </Text>
          <Text className="text-xs text-outline dark:text-[#9CA3AF] mt-0.5">
            Marketplace ponsel
          </Text>

          <View className="flex-row items-end mt-3" style={{ gap: 6 }}>
            <Text className="text-[32px] leading-[36px] font-extrabold text-onSurface dark:text-[#E3F2FD]">
              {ringkasan?.count > 0 ? Number(ringkasan.average).toFixed(1) : "—"}
            </Text>
            <Text className="text-xs text-outline dark:text-[#90CAF9] mb-1.5">/ 5</Text>
          </View>
          <RatingStars value={ringkasan?.average || 0} size={16} className="mt-1" />
          <Text className="text-[11px] text-outline dark:text-[#9CA3AF] mt-1">
            {ringkasan?.count > 0 ? `${ringkasan.count} ${tr('penilaian pengguna')}` : tr("Belum ada penilaian")}
          </Text>
        </View>

        {/* FORM PENILAIAN */}
        <View className="mt-4 rounded-[24px] p-5 border bg-white dark:bg-[#1E293B] border-white dark:border-[#334155]">
          <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD]">
            {data?.mine ? "Ubah penilaianmu" : "Bagaimana pengalamanmu?"}
          </Text>
          <Text className="text-xs text-outline dark:text-[#9CA3AF] mt-1">
            Penilaianmu membantu kami merapikan aplikasi.
          </Text>

          <View className="items-center mt-4">
            <RatingStars value={rating} size={36} editable onChange={setRating} />
            <Text className="text-[11px] text-outline dark:text-[#9CA3AF] mt-2">
              {rating > 0 ? `${rating} ${tr('dari 5 bintang')}` : tr("Ketuk bintang untuk menilai")}
            </Text>
          </View>

          <TextInput
            value={komentar}
            onChangeText={(t) => setKomentar(t.slice(0, 300))}
            placeholder="Saran atau masukan (opsional)"
            placeholderTextColor={isDark ? "#9CA3AF" : "#79747E"}
            multiline
            className="mt-4 rounded-[14px] px-3 py-3 text-sm text-onSurface dark:text-[#E3F2FD] bg-[#F4F8FE] dark:bg-[#0F172A] border border-[#DCE7F5] dark:border-[#334155]"
            style={{ minHeight: 96, textAlignVertical: "top" }}
          />
          <Text className="text-[10px] text-outline dark:text-[#9CA3AF] text-right mt-1">
            {komentar.length}/300
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={kirim}
            disabled={saving}
            className="mt-3 py-3.5 rounded-full items-center bg-primary"
            style={{ opacity: saving ? 0.7 : 1 }}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text className="text-sm font-bold text-white">
                {data?.mine ? "Simpan Perubahan" : user ? "Kirim Penilaian" : "Masuk untuk Menilai"}
              </Text>
            )}
          </TouchableOpacity>

          {data?.mine ? (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={hapus}
              className="mt-2 py-3 rounded-full flex-row items-center justify-center"
              style={{ gap: 6 }}
            >
              <MaterialIcons name="delete-outline" size={18} color="#EF4444" />
              <Text className="text-sm font-bold text-red-500">Hapus Penilaian</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* DAFTAR PENILAIAN */}
        <Text className="text-sm font-bold text-onSurface dark:text-[#E3F2FD] mt-5 mb-2">
          Penilaian pengguna
        </Text>

        <View className="rounded-[20px] overflow-hidden border bg-white dark:bg-[#1E293B] border-white dark:border-[#334155]">
          {loading ? (
            <View className="py-8 items-center">
              <ActivityIndicator color="#2196F3" />
            </View>
          ) : (data?.reviews?.length || 0) === 0 ? (
            <View className="py-8 px-6 items-center">
              <MaterialIcons name="star-outline" size={26} color="#90CAF9" />
              <Text className="text-sm text-onSurface dark:text-[#E3F2FD] font-medium mt-2">
                Belum ada penilaian
              </Text>
              <Text className="text-xs text-outline dark:text-[#9CA3AF] text-center mt-1">
                Jadi yang pertama menilai aplikasi ini.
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
      </ScrollView>
    </View>
  );
}
