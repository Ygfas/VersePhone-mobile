import React, { useEffect } from 'react';
import { View, ActivityIndicator, TouchableOpacity } from 'react-native';
import Text from '../../components/Text.jsx';
import { Stack, useRouter } from 'expo-router';
import { useAuth, checkSession } from '../../store/auth';
import { useAdminTokens } from '../../theme/tokens';
import { AdminToastHost } from '../../components/admin/AdminStates';

export default function AdminLayout() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { colors, spacing, radius, typography } = useAdminTokens();

  useEffect(() => {
    if (!user) {
      checkSession();
    }
  }, [user]);

  const role = String(user?.role || '').toLowerCase();

  if (isLoading && !user) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
          Memeriksa sesi admin...
        </Text>
      </View>
    );
  }

  if (!user || role !== 'admin') {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.xl,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            padding: spacing.xl,
            alignItems: 'center',
          }}
        >
          <Text style={[typography.h2, { color: colors.text, textAlign: 'center' }]}>
            Akses Khusus Admin
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
            ]}
          >
            {user
              ? 'Akun Anda tidak memiliki izin admin untuk membuka dashboard ini.'
              : 'Silakan masuk menggunakan akun admin untuk mengelola toko.'}
          </Text>
          <TouchableOpacity
            onPress={() => router.replace(user ? '/(tabs)' : '/login')}
            accessibilityRole="button"
            style={{
              marginTop: spacing.lg,
              minHeight: 44,
              paddingHorizontal: spacing.xl,
              borderRadius: radius.sm,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
              {user ? 'Kembali ke Beranda' : 'Masuk Admin'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack screenOptions={{ headerShown: false }} />
      <AdminToastHost />
    </View>
  );
}
