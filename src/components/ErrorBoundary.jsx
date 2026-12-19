import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Text from './Text.jsx';

// Menangkap error render agar aplikasi tidak blank putih; tampilan hanya
// muncul saat terjadi crash (alur normal tidak berubah).
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <View className="flex-1 items-center justify-center bg-surface dark:bg-[#0F172A] px-6">
        <Text className="text-2xl font-bold text-onSurface dark:text-[#E3F2FD] mb-2 text-center">
          Terjadi Kesalahan
        </Text>
        <Text className="text-sm text-onSurfaceVariant dark:text-[#90CAF9] mb-6 text-center">
          Aplikasi mengalami kendala saat memuat halaman ini.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Coba lagi"
          onPress={() => this.setState({ error: null })}
          className="bg-primary px-6 py-3 rounded-full"
        >
          <Text className="text-white font-semibold">Coba Lagi</Text>
        </TouchableOpacity>
      </View>
    );
  }
}
