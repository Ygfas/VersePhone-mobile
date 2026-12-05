import { View, ActivityIndicator } from "react-native";

// Tujuan deep link setelah login Google (exp://.../--/google-auth).
// Layar ini hanya singgah sebentar; navigasi asli diatur oleh login.jsx/signup.jsx.
export default function GoogleAuthScreen() {
  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A] items-center justify-center">
      <ActivityIndicator size="large" color="#2196F3" />
    </View>
  );
}
