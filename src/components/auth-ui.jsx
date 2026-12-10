import React from "react";
import { View, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import Text from './Text.jsx';
import TextInput from './TextInput';
import { LinearGradient } from "expo-linear-gradient";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

// Perangkat visual bersama untuk layar auth (login / signup / lupa password):
// latar gradient lembut + blob, panel kaca (glassmorphism), input & tombol
// neumorphism. Semua memakai token biru M3 (#2196F3 / #0D47A1).

const shadow = (isDark) => ({
  shadowColor: isDark ? "#000000" : "#8FB4DA",
  shadowOpacity: isDark ? 0.55 : 0.45,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: isDark ? 0 : 5,
});

export function AuthBackground({ isDark, children }) {
  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? "#0B1220" : "#E8F3FF" }}>
      <LinearGradient
        colors={isDark ? ["#0B1220", "#122033", "#0F172A"] : ["#E6F2FF", "#F7FBFF", "#DCEBFA"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[styles.blob, { width: 300, height: 300, top: -110, right: -90, backgroundColor: isDark ? "rgba(33,150,243,0.20)" : "rgba(33,150,243,0.20)" }]}
      />
      <View
        pointerEvents="none"
        style={[styles.blob, { width: 340, height: 340, bottom: -140, left: -120, backgroundColor: isDark ? "rgba(13,71,161,0.38)" : "rgba(144,202,249,0.42)" }]}
      />
      {children}
    </View>
  );
}

export function AuthCard({ isDark, children, style }) {
  return (
    <View
      style={[
        {
          borderRadius: 26,
          shadowColor: isDark ? "#000000" : "#7FA9D6",
          shadowOpacity: isDark ? 0.45 : 0.22,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 14 },
          elevation: isDark ? 0 : 8,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={isDark ? ["rgba(30,41,59,0.94)", "rgba(15,23,42,0.90)"] : ["rgba(255,255,255,0.96)", "rgba(232,243,255,0.88)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 26,
          borderWidth: 1,
          borderColor: isDark ? "rgba(148,163,184,0.22)" : "rgba(255,255,255,0.95)",
          overflow: "hidden",
          padding: 18,
        }}
      >
        {children}
      </LinearGradient>
    </View>
  );
}

export function AuthField({
  isDark,
  label,
  icon,
  right,
  error,
  touched,
  style,
  ...inputProps
}) {
  return (
    <View className="w-full mb-3.5" style={style}>
      {label ? (
        <Text className="text-[13px] font-semibold text-onSurfaceVariant dark:text-[#90CAF9] mb-2 ml-1">
          {label}
        </Text>
      ) : null}
      <View style={{ borderRadius: 18, ...shadow(isDark) }}>
        <View
          className={`flex-row items-center rounded-[18px] px-4 h-[54px] border ${
            isDark ? "bg-[#111C2D] border-[#243449]" : "bg-[#F8FBFF] border-white"
          }`}
        >
          {icon ? (
            <MaterialIcons
              name={icon}
              size={21}
              color={isDark ? "#90CAF9" : "#0D47A1"}
              style={{ marginRight: 10 }}
            />
          ) : null}
          <TextInput
            className="flex-1 text-[15px] text-onSurface dark:text-[#E3F2FD]"
            placeholderTextColor={isDark ? "#7C8DA6" : "#8A9BB0"}
            {...inputProps}
          />
          {right}
        </View>
      </View>
      {touched && error ? (
        <Text className="text-[11px] text-error dark:text-red-300 mt-1.5 ml-1.5">{error}</Text>
      ) : null}
    </View>
  );
}

export function AuthButton({ title, onPress, loading, disabled, icon, style }) {
  const off = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={off}
      activeOpacity={0.85}
      style={[
        {
          borderRadius: 999,
          opacity: off ? 0.55 : 1,
          shadowColor: "#1976D2",
          shadowOpacity: 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={["#5AB0F8", "#2196F3", "#1976D2"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          height: 54,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            {icon ? <MaterialIcons name={icon} size={20} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
            <Text className="text-white font-bold text-[15px] tracking-wide">{title}</Text>
          </>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

export function StepDots({ active, total = 3, isDark }) {
  return (
    <View className="flex-row items-center justify-center mb-4">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            width: i === active ? 22 : 8,
            height: 8,
            borderRadius: 999,
            marginHorizontal: 3,
            backgroundColor:
              i === active ? "#2196F3" : isDark ? "rgba(144,202,249,0.35)" : "rgba(13,71,161,0.18)",
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: "absolute", borderRadius: 999 },
});
