import React from 'react';
import { View, Modal, Pressable, ScrollView, TouchableOpacity } from 'react-native';
import Text from '../Text.jsx';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

// Modal picker checkout (kurir, metode pembayaran, alamat) dipisah dari
// layar checkout supaya layarnya lebih ringkas.

export function CourierPickerModal({ visible, onClose, couriers, selectedCourier, onSelect }) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
        <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 gap-3">
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-2">Pilih Opsi Pengiriman</Text>
          {couriers.map(c => (
            <TouchableOpacity
              key={c.id}
              onPress={() => onSelect(c)}
              className={`p-4 rounded-[16px] border flex-row items-center justify-between ${selectedCourier.id === c.id ? 'border-primary bg-primary/5' : 'border-outlineVariant dark:border-[#334155]'}`}
            >
              <View className="flex-1 mr-2">
                <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{c.name}</Text>
                <Text className="text-xs text-outline dark:text-[#90CAF9] mt-0.5">{c.estimate}</Text>
              </View>
              <Text className="font-bold text-sm text-primary shrink-0" numberOfLines={1}>Rp {c.price.toLocaleString('id-ID')}</Text>
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function PaymentPickerModal({ visible, onClose, paymentMethods, selectedPayment, onSelect }) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
        <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 max-h-[80%]">
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-4">Pilih Metode Pembayaran</Text>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {paymentMethods.map(p => (
              <TouchableOpacity
                key={p.id}
                onPress={() => onSelect(p)}
                className={`p-4 rounded-[16px] border flex-row items-center gap-3 ${selectedPayment.id === p.id ? 'border-primary bg-primary/5' : 'border-outlineVariant dark:border-[#334155]'}`}
              >
                <MaterialIcons name={p.icon} size={24} color="#2196F3" />
                <View className="flex-1">
                  <Text className="text-xs text-outline">{p.group}</Text>
                  <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{p.name}</Text>
                </View>
                {selectedPayment.id === p.id && <MaterialIcons name="check-circle" size={20} color="#2196F3" />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function AddressPickerModal({ visible, onClose, addresses, selectedAddress, onSelect, onAddAddress, onEditAddress }) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
        <Pressable className="bg-surface dark:bg-[#0F172A] rounded-t-[24px] p-6 gap-3 max-h-[85%]">
          <Text className="text-lg font-bold text-onSurface dark:text-[#E3F2FD] mb-2">Pilih Alamat Pengiriman</Text>
          {addresses.length > 0 ? (
            <ScrollView contentContainerStyle={{ gap: 10 }}>
              {addresses.map(addr => {
                const isSelected = selectedAddress && selectedAddress.id === addr.id;
                return (
                  <TouchableOpacity
                    key={addr.id}
                    onPress={() => onSelect(addr)}
                    className={`p-4 rounded-[16px] border ${isSelected ? 'border-primary bg-primary/10' : 'border-outlineVariant dark:border-[#334155] bg-surfaceContainerLow dark:bg-[#0F172A]'}`}
                  >
                    <View className="flex-row items-center justify-between mb-1">
                      <View className="flex-row items-center gap-2 flex-1 mr-2 flex-wrap">
                        <Text className="font-bold text-sm text-onSurface dark:text-[#E3F2FD]">{addr.name}</Text>
                        <View className={`px-2 py-0.5 rounded ${isSelected ? 'bg-primary' : 'bg-surfaceContainerHigh'}`}>
                          <Text className={`text-[10px] font-bold ${isSelected ? 'text-white' : 'text-outline'}`}>{addr.label}</Text>
                        </View>
                      </View>
                      <View className="flex-row items-center gap-1">
                        {isSelected && <MaterialIcons name="check-circle" size={20} color="#2196F3" />}
                        <TouchableOpacity
                          onPress={() => onEditAddress && onEditAddress(addr)}
                          activeOpacity={0.7}
                          accessibilityRole="button"
                          accessibilityLabel="Edit Alamat"
                          className="p-1.5"
                        >
                          <MaterialIcons name="edit" size={20} color="#2196F3" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text className="text-xs text-onSurfaceVariant dark:text-[#90CAF9] mt-1" numberOfLines={2}>
                      {addr.detail}
                    </Text>
                    <Text className="text-[11px] text-outline dark:text-[#90CAF9] mt-1">{addr.phone}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                onPress={onAddAddress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Tambah Alamat"
                className="border border-primary rounded-[16px] py-3 items-center mt-1"
              >
                <Text className="text-sm font-bold text-primary">Tambah Alamat</Text>
              </TouchableOpacity>
            </ScrollView>
          ) : (
            <View className="items-center py-6">
              <MaterialIcons name="location-off" size={48} color="#80756C" />
              <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] mt-3 text-center">
                Belum ada alamat tersimpan
              </Text>
              <TouchableOpacity
                onPress={onAddAddress}
                activeOpacity={0.8}
                className="bg-primary px-6 py-2.5 rounded-[12px] mt-4"
              >
                <Text className="text-white font-bold text-xl px-10">Tambah Alamat</Text>
              </TouchableOpacity>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
