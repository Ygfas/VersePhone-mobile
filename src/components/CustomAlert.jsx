import { View, Animated, Modal, TouchableOpacity, Pressable, ScrollView } from 'react-native';
import Text from './Text.jsx';
import React, { useEffect, useState } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export default function CustomAlert({ visible, title, message, buttons, onClose, variant = 'default', icon }) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: false }).start();
    } else {
      Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: false }).start();
    }
  }, [visible, anim]);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  const config = {
    default: { title: 'text-slate-900 dark:text-white', btn: 'bg-[#2196F3]', iconName: 'info', iconBg: 'bg-blue-50 dark:bg-blue-950/50 text-[#2196F3]' },
    success: { title: 'text-emerald-800 dark:text-emerald-300', btn: 'bg-emerald-600', iconName: 'check-circle', iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600' },
    error: { title: 'text-rose-800 dark:text-rose-300', btn: 'bg-rose-600', iconName: 'error', iconBg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600' },
    warning: { title: 'text-amber-800 dark:text-amber-300', btn: 'bg-amber-600', iconName: 'warning', iconBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-600' },
    confirm: { title: 'text-blue-900 dark:text-blue-200', btn: 'bg-[#2196F3]', iconName: 'help', iconBg: 'bg-blue-50 dark:bg-blue-950/50 text-[#2196F3]' },
    payment: { title: 'text-purple-900 dark:text-purple-200', btn: 'bg-purple-600', iconName: 'payment', iconBg: 'bg-purple-50 dark:bg-purple-950/50 text-purple-600' },
    delete: { title: 'text-rose-900 dark:text-rose-200', btn: 'bg-rose-600', iconName: 'delete-forever', iconBg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600' },
  }[variant] || { title: 'text-slate-900 dark:text-white', btn: 'bg-[#2196F3]', iconName: 'info', iconBg: 'bg-blue-50 dark:bg-blue-950/50 text-[#2196F3]' };

  const finalIcon = icon || config.iconName;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-6" onPress={onClose}>
        <Animated.View style={{ transform: [{ scale }], opacity, maxHeight: '85%' }} className="w-full max-w-[340px]">
          <View
            className="bg-white dark:bg-[#1E293B] rounded-[32px] overflow-hidden border border-slate-100 dark:border-slate-800"
            style={{ 
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.25,
              shadowRadius: 32,
              elevation: 24 
            }}
          >
            <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false} bounces={false}>
            <View className="items-center mb-5">
              <View className={`w-16 h-16 rounded-2xl items-center justify-center mb-4 ${config.iconBg}`}>
                <MaterialIcons name={finalIcon} size={32} />
              </View>
              {title && (
                <Text className={`${config.title} text-2xl font-black tracking-tight text-center mb-2`}>{title}</Text>
              )}
              {message && (
                <Text className="text-slate-600 dark:text-slate-300 text-base leading-relaxed text-center font-medium">{message}</Text>
              )}
            </View>

            <View className="flex-col gap-3 mt-2">
              {buttons.map((btn, i) => {
                const isPrimary = btn.variant === 'primary' || (!btn.variant && btn.style !== 'cancel');
                return (
                <TouchableOpacity
                  key={i}
                  className={`w-full py-4 rounded-2xl items-center justify-center shadow-lg shadow-blue-500/25 ${
                    isPrimary ? config.btn : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                  activeOpacity={0.8}
                  onPress={() => {
                    onClose?.();
                    if (btn.onPress) btn.onPress();
                  }}
                >
                  <Text className={`text-base font-bold ${
                    isPrimary ? 'text-white' : 'text-slate-700 dark:text-slate-200'
                  }`}>
                    {btn.text}
                  </Text>
                </TouchableOpacity>
                );
              })}
            </View>
            </ScrollView>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
