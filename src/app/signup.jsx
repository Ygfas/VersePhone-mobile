import React, { useState, useRef } from "react";
import {
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Modal,
  Pressable,
  ActivityIndicator} from 'react-native';
import Text from '../components/Text.jsx';
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import GoogleLogo from "../components/GoogleLogo";
import { AuthBackground, AuthCard, AuthField, AuthButton } from "../components/auth-ui";
import { useThemeMode } from "../store/theme-store";
import { useTranslatedText, tr, useLanguage } from "../store/language-store";
import { register, loginWithGoogle } from "../store/auth";
import { TERMS_EN, PRIVACY_EN } from "../lib/legal-en";
import { useVerseAlert } from "../hooks/useVerseAlert";
import { useKeyboardScroll } from "../hooks/useKeyboardScroll";

const TERMS_TEXT = `Syarat & Ketentuan Versephone

1. Akun
- Anda wajib memberikan data yang benar (nama, nomor seluler, email).
- Anda bertanggung jawab menjaga kerahasiaan password akun.
- Satu akun digunakan untuk satu pengguna; penyalahgunaan dapat dinonaktifkan.

2. Pembelian
- Harga dan stok mengikuti data terbaru di aplikasi.
- Pesanan dianggap sah setelah pembayaran berhasil diverifikasi.
- Pembatalan mengikuti status pesanan dan kebijakan penjual.

3. Garansi & Pengembalian
- Produk baru bergaransi resmi sesuai ketentuan pabrikan.
- Pengembalian/penukaran maksimal 7 hari sejak pesanan diterima, dengan kondisi lengkap.
- Kerusakan akibat pemakaian tidak termasuk garansi.

4. Pembatasan
- Versephone tidak bertanggung jawab atas gangguan jaringan atau layanan pihak ketiga.
- Kami dapat memperbarui ketentuan ini dan menampilkannya di aplikasi.`;

const PRIVACY_TEXT = `Kebijakan Privasi Versephone

1. Data yang dikumpulkan
- Identitas akun: nama/username, email, nomor seluler.
- Data pesanan: produk, alamat pengiriman, riwayat transaksi.
- Data perangkat seperlunya untuk menjaga keamanan sesi login.

2. Penggunaan data
- Memproses pesanan, pembayaran, pengiriman, dan dukungan pelanggan.
- Mengirim notifikasi status pesanan dan kode verifikasi (OTP) ke email Anda.
- Tidak menjual atau membagikan data pribadi ke pihak lain untuk iklan.

3. Penyimpanan & keamanan
- Password disimpan dalam bentuk hash (tidak dapat dibaca sebagai teks).
- Kode OTP berlaku 10 menit dan hanya dapat dipakai satu kali.
- Akses data dibatasi pada petugas yang berkepentingan.

4. Hak Anda
- Melihat dan memperbarui profil kapan saja melalui menu Akun.
- Meminta penghapusan akun dengan menghubungi layanan pelanggan.

5. Persetujuan
- Dengan mencentang "Saya setuju", Anda menyetujui Syarat & Ketentuan serta Kebijakan Privasi ini.`;

export default function SignUp() {
  const isDark = useThemeMode();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { alert } = useVerseAlert();
  const scrollRef = useRef(null);
  useKeyboardScroll(scrollRef);
  const [isChecked, setIsChecked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [policyDoc, setPolicyDoc] = useState(null); // null | 'terms' | 'privacy'
  const [touched, setTouched] = useState({
    name: false,
    phone: false,
    email: false,
    password: false,
    terms: false,
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Dokumen legal panjang: versi Inggris statis (tanpa jaringan).
  const lang = useLanguage();
  const legalDoc = (doc) =>
    lang === 'en'
      ? doc === 'privacy' ? PRIVACY_EN : TERMS_EN
      : doc === 'privacy' ? PRIVACY_TEXT : TERMS_TEXT;

  const tSignUp = useTranslatedText("Daftar");
  const tLogin = useTranslatedText("Masuk");
  const tNameOrUsername = useTranslatedText("Nama atau Username");
  const tEnterNameOrUsername = useTranslatedText("Masukkan Nama atau Username");
  const tPhoneNumber = useTranslatedText("Nomor Seluler");
  const tEnterPhoneNumber = useTranslatedText("Masukkan Nomor Seluler");
  const tEmail = useTranslatedText("Email");
  const tEnterEmail = useTranslatedText("Masukkan Email");
  const tPassword = useTranslatedText("Password");
  const tEnterPassword = useTranslatedText("Masukkan Password");
  const tPasswordSecurity = useTranslatedText("Keamanan password:");
  const tOr = useTranslatedText("atau");
  const tGoogle = useTranslatedText("Lanjutkan dengan Google");
  const tSigningUp = useTranslatedText("Mendaftar...");
  const tSignUpFailed = useTranslatedText("Pendaftaran gagal");
  const tFillAllFields = useTranslatedText("Semua field wajib diisi");
  const tUserExists = useTranslatedText("Email atau Username sudah terdaftar!");

  const validatePassword = (value) => {
    if (!value) return "Password wajib diisi.";
    if (value.length < 8) return "Password minimal 8 karakter.";
    if (!/\d/.test(value)) return "Password harus mengandung angka (0-9).";
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) return "Password harus mengandung simbol (contoh: @, #, !, dll).";
    return "";
  };

  const getPasswordStrength = (value) => {
    if (!value) return { score: 0, label: "", color: "transparent" };
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[A-Z]/.test(value)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(value)) score += 1;

    const labels = ["Sangat Lemah", "Lemah", "Sedang", "Kuat", "Sangat Kuat"];
    const colors = ["#B3261E", "#FF9800", "#FBC02D", "#2E7D32", "#1B5E20"];
    return { score, label: labels[score], color: colors[score] };
  };

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePhone = (phone) => /^(\+62|62|0)8[0-9]{8,12}$/.test(phone.replace(/\s/g, ""));

  const nameError = !name.trim() ? "Nama atau Username wajib diisi." : "";
  const emailError = !email.trim() ? "Email wajib diisi." : !validateEmail(email) ? "Format email tidak valid." : "";
  const phoneError = !phone.trim() ? "Nomor seluler wajib diisi." : !validatePhone(phone) ? "Format nomor telepon tidak valid." : "";
  const passwordError = validatePassword(password);
  const termsError = !isChecked ? "Anda harus menyetujui syarat & ketentuan." : "";

  const strength = getPasswordStrength(password);
  const isPasswordValid = passwordError === "";

  const canSubmit = isPasswordValid && isChecked && !nameError && !emailError && !phoneError;

  const handleSignUp = async () => {
    setTouched({
      name: true,
      phone: true,
      email: true,
      password: true,
      terms: true,
    });

    if (!canSubmit) {
      const firstError = nameError || phoneError || emailError || passwordError || termsError;
      alert(tSignUpFailed, firstError || tFillAllFields);
      return;
    }

    setIsSubmitting(true);
    const result = await register(name.trim(), phone.trim(), email.trim(), password);
    setIsSubmitting(false);

    if (result.success) {
      alert(tr("Berhasil"), `${tr('Akun')} ${result.username} ${tr('berhasil dibuat! Silakan login.')}`, [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } else {
      let errorMsg = result.error;
      if (errorMsg.includes("sudah terdaftar")) errorMsg = tUserExists;
      alert(tSignUpFailed, errorMsg);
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
        alert(tSignUpFailed, result.error);
      }
    } catch (error) {
      alert(tSignUpFailed, error.message || "Gagal login dengan Google");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthBackground isDark={isDark}>
      <KeyboardAvoidingView
        behavior="padding"
        className="flex-1"
      >
        <View style={{ height: insets.top + 8 }} />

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
            onPress={() => router.push("/login")}
            activeOpacity={0.8}
            className={`px-4 h-10 rounded-full items-center justify-center ${
              isDark ? "bg-[#1E3A5F]/70" : "bg-white/80"
            }`}
            style={{ borderWidth: 1, borderColor: isDark ? "rgba(144,202,249,0.3)" : "rgba(33,150,243,0.25)" }}
          >
            <Text className="text-sm font-bold text-primary dark:text-[#90CAF9]">{tLogin}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-4">
            <Text className="text-[22px] font-extrabold text-onSurface dark:text-[#E3F2FD]">
              Buat Akun Baru
            </Text>
            <Text className="text-[12px] text-onSurfaceVariant dark:text-[#90CAF9] mt-1">
              Lengkapi data diri Anda untuk mulai belanja di Versephone.
            </Text>
          </View>

          <AuthCard isDark={isDark}>
            <AuthField
              isDark={isDark}
              label={tNameOrUsername}
              icon="person"
              placeholder={tEnterNameOrUsername}
              value={name}
              onChangeText={setName}
              onBlur={() => setTouched({ ...touched, name: true })}
              autoCapitalize="words"
              error={nameError}
              touched={touched.name}
            />

            <AuthField
              isDark={isDark}
              label={tPhoneNumber}
              icon="phone"
              placeholder={tEnterPhoneNumber}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              onBlur={() => setTouched({ ...touched, phone: true })}
              error={phoneError}
              touched={touched.phone}
            />

            <AuthField
              isDark={isDark}
              label={tEmail}
              icon="mail"
              placeholder={tEnterEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              onBlur={() => setTouched({ ...touched, email: true })}
              error={emailError}
              touched={touched.email}
            />

            <AuthField
              isDark={isDark}
              label={tPassword}
              icon="vpn-key"
              placeholder={tEnterPassword}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onBlur={() => setTouched({ ...touched, password: true })}
              error={passwordError}
              touched={touched.password}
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

            {password.length > 0 && (
              <View className="mb-3 px-1">
                <View className="flex-row">
                  {[1, 2, 3, 4].map((seg) => (
                    <View
                      key={seg}
                      className="flex-1 h-[5px] rounded-full"
                      style={{
                        backgroundColor: seg <= strength.score ? strength.color : isDark ? "#243449" : "#DCE9F6",
                        marginRight: seg < 4 ? 4 : 0,
                      }}
                    />
                  ))}
                </View>
                <Text className="text-[11px] font-semibold mt-1.5" style={{ color: strength.color }}>
                  {tPasswordSecurity} {strength.label}
                </Text>
              </View>
            )}

            <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mb-4 px-1">
              Ketentuan: minimal 8 karakter, mengandung angka dan simbol.
            </Text>

            {/* PERSETUJUAN + KEBIJAKAN */}
            <TouchableOpacity
              onPress={() => setIsChecked(!isChecked)}
              activeOpacity={0.8}
              className="flex-row items-start mb-1"
            >
              <View
                className={`w-[20px] h-[20px] rounded-[7px] items-center justify-center mr-2.5 mt-[1px] border ${
                  isChecked
                    ? "bg-primary border-primary"
                    : isDark
                    ? "border-[#475569] bg-[#111C2D]"
                    : "border-[#9DBBDB] bg-white"
                }`}
              >
                {isChecked && <MaterialIcons name="check" size={14} color="#FFFFFF" />}
              </View>
              <Text className="flex-1 text-[12px] leading-5 text-onSurfaceVariant dark:text-[#90CAF9]">
                Saya setuju dengan{" "}
                <Text
                  onPress={() => setPolicyDoc("terms")}
                  className="font-bold text-primary dark:text-[#90CAF9]"
                >
                  Syarat & Ketentuan
                </Text>{" "}
                serta{" "}
                <Text
                  onPress={() => setPolicyDoc("privacy")}
                  className="font-bold text-primary dark:text-[#90CAF9]"
                >
                  Kebijakan Privasi
                </Text>{" "}
                Versephone.
              </Text>
            </TouchableOpacity>
            {touched.terms && termsError ? (
              <Text className="text-[11px] text-error dark:text-red-300 mb-3">{termsError}</Text>
            ) : (
              <View className="mb-4" />
            )}

            <AuthButton
              title={isSubmitting ? tSigningUp : tSignUp}
              loading={isSubmitting}
              disabled={!canSubmit}
              onPress={handleSignUp}
            />

            <View className="flex-row items-center my-4">
              <View className={`flex-1 h-[1px] ${isDark ? "bg-[#243449]" : "bg-[#D6E6F7]"}`} />
              <Text className="text-[11px] text-onSurfaceVariant dark:text-[#90CAF9] mx-3 font-medium">
                {tOr}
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
        </ScrollView>

        {/* MODAL KEBIJAKAN */}
        <Modal visible={!!policyDoc} transparent animationType="fade" onRequestClose={() => setPolicyDoc(null)}>
          <Pressable
            className="flex-1 justify-center px-5"
            style={{ backgroundColor: "rgba(6,14,26,0.55)" }}
            onPress={() => setPolicyDoc(null)}
          >
            <Pressable onPress={() => {}} style={{ maxHeight: "80%" }}>
              <AuthCard isDark={isDark}>
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[16px] font-bold text-onSurface dark:text-[#E3F2FD]">
                    {policyDoc === "privacy" ? "Kebijakan Privasi" : "Syarat & Ketentuan"}
                  </Text>
                  <TouchableOpacity onPress={() => setPolicyDoc(null)} style={{ padding: 6 }}>
                    <MaterialIcons name="close" size={20} color={isDark ? "#E3F2FD" : "#0D47A1"} />
                  </TouchableOpacity>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 340 }}>
                  <Text translate={false} className="text-[12px] leading-5 text-onSurfaceVariant dark:text-[#CADCFC]">
                    {legalDoc(policyDoc)}
                  </Text>
                </ScrollView>
                <AuthButton
                  title="Saya Mengerti"
                  onPress={() => {
                    setIsChecked(true);
                    setPolicyDoc(null);
                  }}
                  style={{ marginTop: 14 }}
                />
              </AuthCard>
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}
