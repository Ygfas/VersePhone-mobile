import React from "react";
import { View, TouchableOpacity } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

// Bintang rating: tampilan (read-only) atau bisa diketuk (editable).
// Warna sengaja satu aksen amber supaya tetap kontras di tema biru aplikasi.
const WARNA_ISI = "#F59E0B";
const WARNA_KOSONG = "#CBD5E1";

function ikonBintang(nilai, index) {
  if (nilai >= index + 1) return "star";
  if (nilai >= index + 0.5) return "star-half";
  return "star-border";
}

export default function RatingStars({
  value = 0,
  size = 14,
  editable = false,
  onChange,
  className = "",
}) {
  const bintang = [0, 1, 2, 3, 4];

  return (
    <View className={`flex-row items-center ${className}`} style={{ gap: 2 }}>
      {bintang.map((index) => {
        const isi = ikonBintang(Number(value) || 0, index);
        const warna = isi === "star-border" ? WARNA_KOSONG : WARNA_ISI;

        if (!editable) {
          return <MaterialIcons key={index} name={isi} size={size} color={warna} />;
        }

        return (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel={`Beri ${index + 1} bintang`}
            onPress={() => onChange && onChange(index + 1)}
          >
            <MaterialIcons
              name={Number(value) >= index + 1 ? "star" : "star-border"}
              size={size}
              color={Number(value) >= index + 1 ? WARNA_ISI : WARNA_KOSONG}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
