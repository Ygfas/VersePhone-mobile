import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// Permukaan gabungan neumorphism + glassmorphism:
// - neumorph: bayangan lembut kebiruan + sudut membulat besar (kesan timbul)
// - glass: gradien tipis putih -> biru es + garis tepi terang (kesan kaca)
// Dipakai untuk kartu produk di home dan panel di halaman detail.
export default function GlassCard({ isDark, radius = 18, style, contentStyle, children }) {
  return (
    <View
      style={[
        {
          borderRadius: radius,
          shadowColor: isDark ? "#000000" : "#1E4E8C",
          shadowOpacity: isDark ? 0.35 : 0.12,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 10 },
          elevation: isDark ? 0 : 5,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={isDark ? ["#22304A", "#16233A"] : ["#FFFFFF", "#EAF2FC"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: radius,
          borderWidth: 1,
          borderColor: isDark ? "rgba(71,85,105,0.7)" : "rgba(255,255,255,0.95)",
          overflow: "hidden",
        }}
      >
        <View style={contentStyle}>{children}</View>
      </LinearGradient>
    </View>
  );
}
