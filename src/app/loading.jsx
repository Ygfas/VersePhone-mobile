import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import Text from '../components/Text.jsx';

export default function Loading() {
  return (
    <View className="flex-1 bg-surface dark:bg-[#0F172A] items-center justify-center">
      <View className="w-[182px] h-[180px] bg-primary rounded-[28px] items-center justify-center p-4 shadow-sm elevation-1">
        <ActivityIndicator size="large" color="#FFFFFF" className="mb-4" />
        <Text className="text-white text-[28px] font-normal">Loading..</Text>
      </View>
    </View>
  );
}
