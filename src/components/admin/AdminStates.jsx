import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  ActivityIndicator} from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAdminTokens, getStatusTone } from '../../theme/tokens';
import { useAdminToast, hideAdminToast } from '../../store/admin-toast';

export function SkeletonBlock({ height = 16, width = '100%', radius, style }) {
  const { colors, radius: r } = useAdminTokens();
  return (
    <View
      style={[
        {
          height,
          width,
          borderRadius: radius ?? r.sm,
          backgroundColor: colors.surfaceAlt,
        },
        style,
      ]}
    />
  );
}

export function SkeletonCardList({ count = 4, rowHeight = 84 }) {
  const { colors, spacing, radius } = useAdminTokens();
  return (
    <View style={{ gap: spacing.md }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={{
            height: rowHeight,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.lg,
            justifyContent: 'space-between',
          }}
        >
          <SkeletonBlock height={14} width="55%" />
          <SkeletonBlock height={12} width="80%" />
        </View>
      ))}
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, description, actionLabel, onAction }) {
  const { colors, spacing, radius, typography } = useAdminTokens();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.xl,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.md,
        }}
      >
        <MaterialIcons name={icon} size={24} color={colors.textMuted} />
      </View>
      <Text style={[typography.h2, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      {description ? (
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
          ]}
        >
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{
            marginTop: spacing.lg,
            minHeight: 44,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.sm,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }) {
  const { colors, spacing, radius, typography } = useAdminTokens();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.danger,
        borderRadius: radius.md,
        padding: spacing.xl,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.md,
          backgroundColor: colors.dangerSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.md,
        }}
      >
        <MaterialIcons name="error-outline" size={24} color={colors.danger} />
      </View>
      <Text style={[typography.h2, { color: colors.text, textAlign: 'center' }]}>
        Gagal Memuat Data
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
        ]}
      >
        {message || 'Terjadi kendala saat mengambil data dari server.'}
      </Text>
      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Coba lagi"
          style={{
            marginTop: spacing.lg,
            minHeight: 44,
            paddingHorizontal: spacing.lg,
            borderRadius: radius.sm,
            backgroundColor: colors.accent,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <MaterialIcons name="refresh" size={18} color={colors.onAccent} />
          <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
            Coba Lagi
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function StatusBadge({ status, labelOverride }) {
  const { colors, radius, spacing, typography } = useAdminTokens();
  const tone = getStatusTone(status, colors);
  return (
    <View
      accessibilityLabel={`Status ${labelOverride || tone.label}`}
      style={{
        backgroundColor: tone.bg,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radius.sm,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={[typography.caption, { color: tone.text, fontWeight: '700' }]}>
        {labelOverride || tone.label}
      </Text>
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder = 'Cari...', onClear }) {
  const { colors, radius, spacing, typography } = useAdminTokens();
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        paddingHorizontal: spacing.md,
      }}
    >
      <MaterialIcons name="search" size={20} color={colors.textMuted} style={{ marginRight: spacing.sm }} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={[
          typography.body,
          {
            flex: 1,
            color: colors.text,
            paddingVertical: spacing.sm,
          },
        ]}
      />
      {value ? (
        <TouchableOpacity
          onPress={onClear || (() => onChangeText(''))}
          accessibilityRole="button"
          accessibilityLabel="Hapus pencarian"
          style={{
            width: 36,
            height: 36,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name="close" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function SortSheet({ visible, options, value, onSelect, onClose, title = 'Urutkan' }) {
  const { colors, radius, spacing, typography } = useAdminTokens();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: 'flex-end',
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            borderTopWidth: 1,
            borderColor: colors.border,
            padding: spacing.lg,
            paddingBottom: spacing.xl,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.md,
            }}
          >
            <Text style={[typography.h2, { color: colors.text }]}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup menu urut"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <MaterialIcons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={{ gap: spacing.xs }}>
            {options.map((opt) => {
              const active = opt.key === value;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => {
                    onSelect(opt.key);
                    onClose();
                  }}
                  accessibilityRole="button"
                  style={{
                    minHeight: 46,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: spacing.md,
                    borderRadius: radius.sm,
                    backgroundColor: active ? colors.accentSoft : 'transparent',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <MaterialIcons
                      name={opt.dir === 'asc' ? 'arrow-upward' : 'arrow-downward'}
                      size={18}
                      color={active ? colors.accentText : colors.textMuted}
                    />
                    <Text
                      style={[
                        typography.body,
                        {
                          color: active ? colors.accentText : colors.text,
                          fontWeight: active ? '600' : '400',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                  {active ? <MaterialIcons name="check" size={18} color={colors.accentText} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  destructive = false,
  loading = false,
  requireReason = false,
  reasonPlaceholder = 'Tulis alasan...',
  onConfirm,
  onCancel,
}) {
  const { colors, radius, spacing, typography } = useAdminTokens();
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (requireReason && reason.trim().length < 3) return;
    const val = reason.trim();
    setReason('');
    onConfirm(val);
  };

  const handleCancel = () => {
    setReason('');
    onCancel();
  };

  const canSubmit = !requireReason || reason.trim().length >= 3;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <Pressable
        onPress={loading ? undefined : handleCancel}
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.lg,
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.xl,
          }}
        >
          <Text style={[typography.h2, { color: colors.text }]}>{title}</Text>
          {message ? (
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
              {message}
            </Text>
          ) : null}

          {requireReason ? (
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={reasonPlaceholder}
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                typography.body,
                {
                  marginTop: spacing.md,
                  minHeight: 72,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  padding: spacing.md,
                  color: colors.text,
                  textAlignVertical: 'top',
                },
              ]}
            />
          ) : null}

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
            <TouchableOpacity
              onPress={handleCancel}
              disabled={loading}
              accessibilityRole="button"
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: radius.sm,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                {cancelLabel}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirm}
              disabled={loading || !canSubmit}
              accessibilityRole="button"
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: radius.sm,
                backgroundColor: destructive ? colors.danger : colors.accent,
                opacity: loading || !canSubmit ? 0.5 : 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={[typography.body, { color: colors.onAccent, fontWeight: '600' }]}>
                  {confirmLabel}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function AdminToastHost() {
  const toast = useAdminToast();
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography } = useAdminTokens();

  if (!toast) return null;

  const tone =
    toast.type === 'success'
      ? { bg: colors.successSoft, border: colors.success, text: colors.success, icon: 'check-circle' }
      : toast.type === 'error'
      ? { bg: colors.dangerSoft, border: colors.danger, text: colors.danger, icon: 'error' }
      : { bg: colors.infoSoft, border: colors.info, text: colors.info, icon: 'info' };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + spacing.sm,
        left: spacing.lg,
        right: spacing.lg,
        zIndex: 100,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          const cb = toast.onPress;
          hideAdminToast();
          if (cb) cb();
        }}
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: tone.border,
          borderRadius: radius.md,
          padding: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radius.sm,
            backgroundColor: tone.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialIcons name={tone.icon} size={18} color={tone.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
            {toast.title}
          </Text>
          {toast.message ? (
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
              {toast.message}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={hideAdminToast}
          accessibilityRole="button"
          accessibilityLabel="Tutup notifikasi"
          style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialIcons name="close" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
}
