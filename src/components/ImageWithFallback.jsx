import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

// Gambar dengan fallback, memakai expo-image (lebih tangguh untuk data URI
// base64 & URL rusak — tidak crash, tidak pernah putih polos).
export default function ImageWithFallback({ uri, style, className = '', contentFit = 'cover', blurRadius }) {
  // Satu nonce per mount (bukan Date.now() tiap render) supaya expo-image
  // tidak di-remount terus, yang bisa berakhir di "Gambar tidak tersedia".
  const [nonce] = useState(() => Date.now());
  const [failedUri, setFailedUri] = useState(null);

  const processedUri = !uri
    ? uri
    : !uri.startsWith('http')
      ? uri
      : uri.includes('?')
        ? `${uri}&_cb=${nonce}`
        : `${uri}?_cb=${nonce}`;

  if (!processedUri || failedUri === processedUri) {
    return (
      <View style={style} className={`bg-surfaceContainerHigh items-center justify-center ${className}`}>
        <MaterialIcons name="image-not-supported" size={36} color="#90CAF9" />
        <Text className="text-xs text-onSurfaceVariant mt-1">Gambar tidak tersedia</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: processedUri }}
      style={style}
      className={className}
      contentFit={contentFit}
      cachePolicy="memory-disk"
      blurRadius={blurRadius}
      transition={200}
      onError={() => setFailedUri(processedUri)}
    />
  );
}