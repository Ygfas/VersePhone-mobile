import React, { useState, useRef } from "react";
import {
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator} from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { AuthBackground, AuthCard, AuthField, AuthButton, StepDots } from "../components/auth-ui";
import { useThemeMode } from "../store/theme-store";
import { getApiBaseUrl } from "../lib/api";
import { useVerseAlert } from "../hooks/useVerseAlert";
import { useKeyboardScroll } from "../hooks/useKeyboardScroll";
import { tr } from '../store/language-store';

// Lupa password 3 langkah: email -> kode OTP (dikirim ke Gmail) -> password baru.
export default function LupaPassword() {
  const isDark = useThemeMode();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { alert } = useVerseAlert();
  const scrollRef = useRef(null);
  useKeyboardScroll(scrollRef);

  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devOtp, setDevOtp] = useState("");

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const requestOtp = async () => {
    setError("");
    setNotice("");
    if (!validEmail) {
      setError("Format email tidak valid.");
      return;
    }
    setBusy(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`${getApiBaseUrl()}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Gagal mengirim kode OTP.");
        return;
      }

      setNotice(data.message || `Kode OTP dikirim ke ${email.trim()}.`);
      setDevOtp(data.devOtp || "");
      setStep(1);
      setOtp("");
    } catch (e) {
      setError(
        e?.name === "AbortError"
          ? "Server tidak merespons. Coba lagi."
          : "Tidak dapat terhubung ke server."
      );
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async () => {
    setError("");
    if (otp.replace(/\D/g, "").length !== 6) {
      setError("Kode OTP harus 6 angka.");
      return;
    }
    if (password.length < 8 || !/\d/.test(password)) {
      setError("Password minimal 8 karakter dan mengandung angka.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setBusy(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`${getApiBaseUrl()}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.replace(/\D/g, ""),
          newPassword: password,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Gagal memperbarui password.");
        return;
      }

      alert("Berhasil", "Password baru berhasil disimpan. Silakan login.", [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  const title =
    step === 0 ? "Lupa Password" : step === 1 ? "Masukkan Kode OTP" : "Password Baru";

  return (
    <AuthBackground isDark={isDark}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View style={{ height: insets.top + 8 }} />

        <View className="flex-row items-center px-4 h-[52px]">
          <TouchableOpacity
            onPress={() => (step === 0 ? router.back() : setStep(step - 1))}
            activeOpacity={0.8}
            className={`w-11 h-11 rounded-full items-center justify-center ${
              isDark ? "bg-[#1E293B]/80" : "bg-white/80"
            }`}
            style={{ borderWidth: 1, borderColor: isDark ? "rgba(148,163,184,0.25)" : "rgba(255,255,255,0.9)" }}
          >
            <MaterialIcons name="arrow-back" size={22} color={isDark ? "#E3F2FD" : "#0D47A1"} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-5">
            <View
              className={`w-[78px] h-[78px] rounded-[24px] items-center justify-center ${
                isDark ? "bg-[#111C2D]" : "bg-white"
              }`}
              style={{
                shadowColor: isDark ? "#000000" : "#8FB4DA",
                shadowOpacity: isDark ? 0.5 : 0.3,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 8 },
                elevation: isDark ? 0 : 6,
              }}
            >
              <MaterialIcons name={step === 0 ? "mail" : step === 1 ? "mark-email-read" : "lock-reset"} size={38} color="#2196F3" />
            </View>
            <Text className="text-[21px] font-extrabold text-onSurface dark:text-[#E3F2FD] mt-4">
              {title}
            </Text>
            <Text className="text-[12px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1 text-center px-4 leading-5">
              {step === 0
                ? "Masukkan email akun Anda. Kami kirim kode OTP 6 digit ke email tersebut."
                : step === 1
                ? `Kode dikirim ke ${email.trim()}. Berlaku 10 menit.`
                : "Buat password baru yang kuat dan mudah Anda ingat."}
            </Text>
          </View>

          <AuthCard isDark={isDark}>
            <StepDots active={step} total={3} isDark={isDark} />

            {step === 0 && (
              <>
                <AuthField
                  isDark={isDark}
                  label="Email"
                  icon="alternate-email"
                  placeholder="nama@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    setError("");
                  }}
                />
                <AuthButton title="Kirim Kode OTP" loading={busy} onPress={requestOtp} />
              </>
            )}

            {step === 1 && (
              <>
                {notice ? (
                  <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mb-3 leading-4">
                    {notice}
                  </Text>
                ) : null}

                {devOtp ? (
                  <View
                    className={`rounded-[14px] px-3 py-2 mb-3 ${isDark ? "bg-[#1E3A5F]" : "bg-primary/10"}`}
                  >
                    <Text className="text-[11px] text-primary dark:text-[#90CAF9] font-semibold">
                      Mode development (SMTP belum diisi): kode OTP = {devOtp}
                    </Text>
                  </View>
                ) : null}

                <AuthField
                  isDark={isDark}
                  label="Kode OTP"
                  icon="pin"
                  placeholder="______"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(v) => {
                    setOtp(v.replace(/\D/g, ""));
                    setError("");
                  }}
                  style={{ marginBottom: 14 }}
                />

                <AuthButton title="Lanjut" loading={busy} onPress={() => {
                  if (otp.length !== 6) {
                    setError("Kode OTP harus 6 angka.");
                    return;
                  }
                  setError("");
                  setStep(2);
                }} />

                <TouchableOpacity onPress={requestOtp} disabled={busy} className="self-center mt-4" activeOpacity={0.7}>
                  <Text className="text-[12px] font-bold text-primary dark:text-[#90CAF9]">
                    Kirim ulang kode
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {step === 2 && (
              <>
                <AuthField
                  isDark={isDark}
                  label="Password Baru"
                  icon="vpn-key"
                  placeholder={tr('Minimal 8 karakter + angka')}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError("");
                  }}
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
                <AuthField
                  isDark={isDark}
                  label="Ulangi Password"
                  icon="lock-outline"
                  placeholder={tr('Ketik ulang password baru')}
                  secureTextEntry={!showPassword}
                  value={confirm}
                  onChangeText={(v) => {
                    setConfirm(v);
                    setError("");
                  }}
                />
                <AuthButton title="Simpan Password" loading={busy} onPress={submitReset} />
              </>
            )}

            {error ? (
              <Text className="text-[12px] text-error dark:text-red-300 mt-3 text-center">{error}</Text>
            ) : null}
          </AuthCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}
