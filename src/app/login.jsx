import React, { useState, useEffect, useRef } from "react";
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  ScrollView} from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import GoogleLogo from "../components/GoogleLogo";
import { AuthBackground, AuthCard, AuthField, AuthButton } from "../components/auth-ui";
import { useThemeMode } from "../store/theme-store";
import { useTranslatedText } from "../store/language-store";
import { useAuth, login, loginWithGoogle, checkSession } from "../store/auth";
import { useVerseAlert } from "../hooks/useVerseAlert";
import { useKeyboardScroll } from "../hooks/useKeyboardScroll";

export default function Login() {
  const isDark = useThemeMode();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { alert } = useVerseAlert();
  const scrollRef = useRef(null);
  useKeyboardScroll(scrollRef);
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tLogin = useTranslatedText("Masuk");
  const tSignUp = useTranslatedText("Daftar");
  const tNameOrUsername = useTranslatedText("Nama atau Username");
  const tEnterNameOrUsername = useTranslatedText("Masukkan Nama atau Username");
  const tPassword = useTranslatedText("Password");
  const tEnterPassword = useTranslatedText("Masukkan Password");
  const tLoginSuggestion = useTranslatedText(
    "Gunakan akun terdaftar atau pastikan data Anda sudah benar sebelum masuk."
  );
  const tGoogle = useTranslatedText("Lanjutkan dengan Google");
  const tLoggingIn = useTranslatedText("Masuk...");
  const tLoginFailed = useTranslatedText("Login gagal");
  const tFillAllFields = useTranslatedText("Semua field wajib diisi");

  // Cek session saat pertama load
  useEffect(() => {
    checkSession();
  }, []);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      alert(tLoginFailed, tFillAllFields);
      return;
    }

    setIsSubmitting(true);
    const result = await login(username.trim(), password);
    setIsSubmitting(false);

    if (result.success) {
      const role = (result.role || result.user?.role || "").toLowerCase();
      if (role === "admin") {
        router.replace("/overview");
      } else {
        router.replace("/");
      }
    } else {
      alert(tLoginFailed, result.error);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (result.success) {
        const role = (result.role || result.user?.role || "").toLowerCase();
        if (role === "admin") {
          router.replace("/overview");
        } else {
          router.replace("/");
        }
      } else {
        alert(tLoginFailed, result.error);
      }
    } catch (error) {
      alert(tLoginFailed, error.message || "Gagal login dengan Google");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state awal (checkSession)
  if (isLoading && user === null) {
    return (
      <AuthBackground isDark={isDark}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2196F3" />
        </View>
      </AuthBackground>
    );
  }

  return (
    <AuthBackground isDark={isDark}>
      <KeyboardAvoidingView
        behavior="padding"
        className="flex-1"
      >
        <View style={{ height: insets.top + 8 }} />

        {/* Bar atas: kembali + link daftar */}
        <View className="flex-row items-center justify-between px-4 h-[52px]">
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            className={`w-11 h-11 rounded-full items-center justify-center ${
              isDark ? "bg-[#1E293B]/80" : "bg-white/80"
            }`}
            style={{ borderWidth: 1, borderColor: isDark ? "rgba(148,163,184,0.25)" : "rgba(255,255,255,0.9)" }}
          >
            <MaterialIcons name="arrow-back" size={22} color={isDark ? "#E3F2FD" : "#0D47A1"} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/signup")}
            activeOpacity={0.8}
            className={`px-4 h-10 rounded-full items-center justify-center ${
              isDark ? "bg-[#1E3A5F]/70" : "bg-white/80"
            }`}
            style={{ borderWidth: 1, borderColor: isDark ? "rgba(144,202,249,0.3)" : "rgba(33,150,243,0.25)" }}
          >
            <Text className="text-sm font-bold text-primary dark:text-[#90CAF9]">{tSignUp}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo pengguna tetap dipertahankan */}
          <View className="items-center mb-5">
            <View
              className={`w-[96px] h-[96px] rounded-[28px] items-center justify-center ${
                isDark ? "bg-[#111C2D]" : "bg-white"
              }`}
              style={{
                shadowColor: isDark ? "#000000" : "#8FB4DA",
                shadowOpacity: isDark ? 0.5 : 0.35,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 10 },
                elevation: isDark ? 0 : 8,
                borderWidth: 1,
                borderColor: isDark ? "rgba(148,163,184,0.2)" : "rgba(255,255,255,0.95)",
              }}
            >
              <Image
                source={require("../../assets/images/logo-verse.png")}
                resizeMode="contain"
                style={{ width: 66, height: 66 }}
              />
            </View>
            <Text className="text-xl font-extrabold text-onSurface dark:text-[#E3F2FD] mt-3 tracking-[3px] uppercase">
              Versephone
            </Text>
            <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1">
              Toko ponsel resmi & bergaransi
            </Text>
          </View>

          <AuthCard isDark={isDark}>
            <Text className="text-[19px] font-bold text-onSurface dark:text-[#E3F2FD]">
              Masuk ke Akun Anda
            </Text>
            <Text className="text-[12px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1 mb-4">
              Silakan login menggunakan akun yang sudah terdaftar untuk melanjutkan.
            </Text>

            <AuthField
              isDark={isDark}
              label={tNameOrUsername}
              icon="person"
              placeholder={tEnterNameOrUsername}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoComplete="username"
            />

            <AuthField
              isDark={isDark}
              label={tPassword}
              icon="vpn-key"
              placeholder={tEnterPassword}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="password"
              right={
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 6 }}>
                  <MaterialIcons
                    name={showPassword ? "visibility" : "visibility-off"}
                    size={20}
                    color={isDark ? "#90CAF9" : "#4F453D"}
                  />
                </TouchableOpacity>
              }
            />

            <TouchableOpacity
              onPress={() => router.push("/lupa-password")}
              activeOpacity={0.7}
              className="self-end -mt-1 mb-4"
            >
              <Text className="text-[12px] font-bold text-primary dark:text-[#90CAF9]">
                Lupa password?
              </Text>
            </TouchableOpacity>

            <AuthButton
              title={isSubmitting ? tLoggingIn : tLogin}
              loading={isSubmitting}
              onPress={handleLogin}
            />

            <View className="flex-row items-center my-4">
              <View className={`flex-1 h-[1px] ${isDark ? "bg-[#243449]" : "bg-[#D6E6F7]"}`} />
              <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mx-3 font-medium">
                atau
              </Text>
              <View className={`flex-1 h-[1px] ${isDark ? "bg-[#243449]" : "bg-[#D6E6F7]"}`} />
            </View>

            <TouchableOpacity
              onPress={handleGoogleSignIn}
              disabled={isSubmitting}
              activeOpacity={0.85}
              className={`w-full flex-row items-center justify-center h-[52px] rounded-[18px] border ${
                isDark ? "bg-[#111C2D] border-[#243449]" : "bg-white border-white"
              }`}
              style={{
                shadowColor: isDark ? "#000000" : "#8FB4DA",
                shadowOpacity: isDark ? 0.4 : 0.35,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 5 },
                elevation: isDark ? 0 : 4,
              }}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#2196F3" />
              ) : (
                <>
                  <GoogleLogo size={20} />
                  <Text className="text-onSurface dark:text-[#E3F2FD] font-semibold text-[14px] ml-2.5">
                    {tGoogle}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </AuthCard>

          <Text className="text-[11px] text-center text-onSurfaceVariant dark:text-[#90CAF9] mt-4 px-6 leading-4">
            {tLoginSuggestion}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}
