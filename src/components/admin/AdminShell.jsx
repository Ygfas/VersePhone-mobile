import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  BackHandler} from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { useAdminTokens } from '../../theme/tokens';
import { useAuth, logout } from '../../store/auth';
import { ConfirmDialog } from './AdminStates';

const PRIMARY_TABS = [
  { key: 'overview', label: 'Overview', icon: 'dashboard', route: '/(admin)/overview' },
  { key: 'produk', label: 'Produk', icon: 'smartphone', route: '/(admin)/produk' },
  { key: 'invoice', label: 'Invoice', icon: 'receipt-long', route: '/(admin)/invoice' },
  { key: 'laporan', label: 'Laporan', icon: 'analytics', route: '/(admin)/laporan' },
];

const DRAWER_MENU = [
  { key: 'overview', label: 'Overview', icon: 'dashboard', route: '/(admin)/overview' },
  { key: 'produk', label: 'Produk & Stok', icon: 'smartphone', route: '/(admin)/produk' },
  { key: 'kategori', label: 'Kategori Produk', icon: 'category', route: '/(admin)/kategori' },
  { key: 'invoice', label: 'Invoice & Pesanan', icon: 'receipt-long', route: '/(admin)/invoice' },
  { key: 'pembayaran', label: 'Review Pembayaran', icon: 'fact-check', route: '/(admin)/pembayaran' },
  { key: 'laporan', label: 'Laporan & Excel', icon: 'analytics', route: '/(admin)/laporan' },
  { key: 'artikel', label: 'Artikel', icon: 'article', route: '/(admin)/artikel' },
  { key: 'carousel', label: 'Carousel Beranda', icon: 'view-carousel', route: '/(admin)/carousel' },
  { key: 'iklan', label: 'Iklan Random', icon: 'campaign', route: '/(admin)/iklan' },
  { key: 'voucher', label: 'Voucher', icon: 'local-offer', route: '/(admin)/voucher' },
  {
    // Menu bertingkat: parent "Notifikasi" + dropdown dua sub-halaman.
    key: 'notifikasi',
    label: 'Notifikasi',
    icon: 'notifications',
    children: [
      { key: 'notifikasi-daftar', label: 'Notifikasi', icon: 'notifications-none', route: '/(admin)/notifikasi' },
      { key: 'notifikasi-buat', label: 'Buat Notifikasi', icon: 'send', route: '/(admin)/kirim-notifikasi' },
    ],
  },
  { key: 'pengguna', label: 'Pengguna', icon: 'people', route: '/(admin)/pengguna' },
  { key: 'aktivitas', label: 'Log Aktivitas', icon: 'history', route: '/(admin)/aktivitas' },
  { key: 'pengaturan', label: 'Pengaturan Toko', icon: 'settings', route: '/(admin)/pengaturan' },
];

export function AdminShell({
  title,
  subtitle = 'VersePhone Admin',
  showBack = false,
  onBack,
  unreadCount = 0,
  rightAction,
  children,
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { colors, spacing, radius, typography } = useAdminTokens();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [openGroups, setOpenGroups] = useState({});

  const isRouteActive = (route) => {
    const clean = route.replace('/(admin)', '');
    return pathname === clean || pathname.startsWith(`${clean}/`);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [drawerOpen]);

  const navigateTo = (route) => {
    setDrawerOpen(false);
    router.push(route);
  };

  const handleConfirmLogout = async () => {
    setConfirmLogout(false);
    setDrawerOpen(false);
    await logout();
    router.replace('/login');
  };

  const renderDrawerItems = () => (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View>
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.lg,
            borderBottomWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={[typography.h2, { color: colors.text }]}>VersePhone</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]} numberOfLines={1}>
            {user?.username || 'Admin'} · {user?.email || 'admin@versephone'}
          </Text>
        </View>

        <ScrollView style={{ maxHeight: 480 }} contentContainerStyle={{ padding: spacing.sm, gap: 2 }}>
          {DRAWER_MENU.map((item) => {
            // Parent dengan dropdown: render submenu sebagai list bertingkat.
            if (item.children) {
              const childActive = item.children.some((child) => isRouteActive(child.route));
              // Default: terbuka kalau submenu-nya aktif; setelah diklik,
              // pilihan pengguna yang dipakai.
              const expanded = openGroups[item.key] ?? childActive;
              return (
                <View key={item.key}>
                  <TouchableOpacity
                    onPress={() =>
                      setOpenGroups((prev) => ({ ...prev, [item.key]: !expanded }))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ expanded }}
                    style={{
                      minHeight: 44,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      paddingHorizontal: spacing.md,
                      borderRadius: radius.sm,
                      backgroundColor: childActive ? colors.accentSoft : 'transparent',
                    }}
                  >
                    <MaterialIcons
                      name={item.icon}
                      size={20}
                      color={childActive ? colors.accentText : colors.textSecondary}
                    />
                    <Text
                      style={[
                        typography.body,
                        {
                          color: childActive ? colors.accentText : colors.text,
                          fontWeight: childActive ? '600' : '400',
                          flex: 1,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <MaterialIcons
                      name={expanded ? 'expand-less' : 'expand-more'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>

                  {expanded ? (
                    <View
                      style={{
                        marginLeft: spacing.lg,
                        borderLeftWidth: 1,
                        borderColor: colors.border,
                        paddingLeft: spacing.xs,
                      }}
                    >
                      {item.children.map((child) => {
                        const active = isRouteActive(child.route);
                        return (
                          <TouchableOpacity
                            key={child.key}
                            onPress={() => navigateTo(child.route)}
                            accessibilityRole="button"
                            accessibilityLabel={child.label}
                            style={{
                              minHeight: 40,
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: spacing.sm,
                              paddingHorizontal: spacing.md,
                              borderRadius: radius.sm,
                              backgroundColor: active ? colors.accentSoft : 'transparent',
                            }}
                          >
                            <MaterialIcons
                              name={child.icon}
                              size={16}
                              color={active ? colors.accentText : colors.textMuted}
                            />
                            <Text
                              style={[
                                typography.body,
                                {
                                  fontSize: 13,
                                  color: active ? colors.accentText : colors.text,
                                  fontWeight: active ? '600' : '400',
                                  flex: 1,
                                },
                              ]}
                            >
                              {child.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            }

            const active = isRouteActive(item.route);
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => navigateTo(item.route)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={{
                  minHeight: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  paddingHorizontal: spacing.md,
                  borderRadius: radius.sm,
                  backgroundColor: active ? colors.accentSoft : 'transparent',
                }}
              >
                <MaterialIcons
                  name={item.icon}
                  size={20}
                  color={active ? colors.accentText : colors.textSecondary}
                />
                <Text
                  style={[
                    typography.body,
                    {
                      color: active ? colors.accentText : colors.text,
                      fontWeight: active ? '600' : '400',
                      flex: 1,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View
        style={{
          padding: spacing.sm,
          borderTopWidth: 1,
          borderColor: colors.border,
          gap: spacing.xs,
        }}
      >
        <TouchableOpacity
          onPress={() => navigateTo('/(tabs)')}
          accessibilityRole="button"
          style={{
            minHeight: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingHorizontal: spacing.md,
            borderRadius: radius.sm,
          }}
        >
          <MaterialIcons name="storefront" size={20} color={colors.textSecondary} />
          <Text style={[typography.body, { color: colors.text }]}>Lihat Toko (User)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setConfirmLogout(true)}
          accessibilityRole="button"
          style={{
            minHeight: 44,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingHorizontal: spacing.md,
            borderRadius: radius.sm,
          }}
        >
          <MaterialIcons name="logout" size={20} color={colors.danger} />
          <Text style={[typography.body, { color: colors.danger, fontWeight: '600' }]}>Keluar</Text>
        </TouchableOpacity>

        <Text style={[typography.caption, { color: colors.textMuted, paddingHorizontal: spacing.md, paddingTop: 4 }]}>
          Versi 1.0.0
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.background }}>
      {isWide ? (
        <View
          style={{
            width: 240,
            backgroundColor: colors.surface,
            borderRightWidth: 1,
            borderColor: colors.border,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
        >
          {renderDrawerItems()}
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        {/* Header */}
        <View
          style={{
            paddingTop: insets.top,
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderColor: colors.border,
          }}
        >
          <View
            style={{
              height: 56,
              paddingHorizontal: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              {showBack ? (
                <TouchableOpacity
                  onPress={onBack || (() => router.back())}
                  accessibilityRole="button"
                  accessibilityLabel="Kembali"
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <MaterialIcons name="arrow-back" size={22} color={colors.text} />
                </TouchableOpacity>
              ) : !isWide ? (
                <TouchableOpacity
                  onPress={() => setDrawerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Buka menu navigasi"
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <MaterialIcons name="menu" size={22} color={colors.text} />
                </TouchableOpacity>
              ) : (
                <View style={{ width: spacing.sm }} />
              )}

              <View style={{ flex: 1, marginLeft: spacing.xs }}>
                <Text style={[typography.h2, { color: colors.text }]} numberOfLines={1}>
                  {title}
                </Text>
                {subtitle ? (
                  <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {rightAction || null}
              <TouchableOpacity
                onPress={() => router.push('/(admin)/notifikasi')}
                accessibilityRole="button"
                accessibilityLabel="Notifikasi"
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <MaterialIcons name="notifications-none" size={22} color={colors.text} />
                {unreadCount > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      backgroundColor: colors.danger,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 3,
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Body */}
        <View style={{ flex: 1 }}>{children}</View>

        {/* Bottom Tab Bar on Mobile */}
        {!isWide && !showBack ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderColor: colors.border,
              paddingBottom: insets.bottom,
              flexDirection: 'row',
            }}
          >
            {PRIMARY_TABS.map((tab) => {
              const clean = tab.route.replace('/(admin)', '');
              const active = pathname === clean || pathname.startsWith(`${clean}/`);
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => router.replace(tab.route)}
                  accessibilityRole="tab"
                  accessibilityLabel={tab.label}
                  style={{
                    flex: 1,
                    minHeight: 54,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: spacing.xs,
                  }}
                >
                  <MaterialIcons
                    name={tab.icon}
                    size={22}
                    color={active ? colors.accent : colors.textMuted}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        marginTop: 2,
                        color: active ? colors.accentText : colors.textMuted,
                        fontWeight: active ? '700' : '500',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Mobile Slide Drawer */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <Pressable
          onPress={() => setDrawerOpen(false)}
          style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.overlay }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: 276,
              maxWidth: '82%',
              height: '100%',
              backgroundColor: colors.surface,
              borderRightWidth: 1,
              borderColor: colors.border,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            }}
          >
            {renderDrawerItems()}
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirmLogout}
        title="Keluar dari Akun Admin?"
        message="Anda perlu masuk kembali untuk mengakses dashboard manajemen toko."
        confirmLabel="Keluar"
        destructive
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </View>
  );
}
