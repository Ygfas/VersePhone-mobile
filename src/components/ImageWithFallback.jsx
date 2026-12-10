import React, { useState, useEffect, useRef } from 'react';
import { View} from 'react-native';
import Text from './Text.jsx';
import { Image } from 'expo-image';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

// Gambar dengan fallback, memakai expo-image (lebih tangguh untuk data URI
// base64 & URL rusak — tidak crash, tidak pernah putih polos).
// fallbackUri dipakai kalau uri utama gagal (mis. URL lama dengan IP host
// yang sudah berubah).
export default function ImageWithFallback({
  uri,
  fallbackUri,
  style,
  className = '',
  contentFit = 'cover',
  blurRadius,
}) {
  // Nonce baru tiap percobaan supaya expo-image tidak memakai cache error.
  const stateKey = `${uri || ''}|${fallbackUri || ''}`;
  const [img, setImg] = useState(() => ({
    key: stateKey,
    attempt: 0,
    retried: false,
    dead: false,
    nonce: Date.now(),
  }));
  // Saat kartu dipakai ulang untuk produk lain, hitungan mulai dari nol tanpa
  // perlu setState di dalam effect.
  const active =
    img.key === stateKey
      ? img
      : { key: stateKey, attempt: 0, retried: false, dead: false, nonce: img.nonce };
  const retryTimer = useRef(null);

  const candidates = (fallbackUri && fallbackUri !== uri ? [uri, fallbackUri] : [uri]).filter(
    (u) => typeof u === 'string' && u.trim()
  );

  useEffect(() => () => clearTimeout(retryTimer.current), []);

  const current = candidates[Math.min(active.attempt, candidates.length - 1)];
  const processedUri = !current
    ? null
    : !current.startsWith('http')
      ? current
      : current.includes('?')
        ? `${current}&_cb=${active.nonce}`
        : `${current}?_cb=${active.nonce}`;

  // Satu kegagalan jaringan sesaat (server lambat / gambar belum siap) tidak
  // boleh langsung menampilkan "Gambar tidak tersedia" selamanya.
  const handleError = () => {
    if (active.attempt < candidates.length - 1) {
      setImg({ ...active, attempt: active.attempt + 1 });
      return;
    }
    if (!active.retried) {
      clearTimeout(retryTimer.current);
      retryTimer.current = setTimeout(() => {
        setImg({ ...active, attempt: 0, retried: true, nonce: Date.now() });
      }, 700);
      return;
    }
    setImg({ ...active, dead: true });
  };

  if (!processedUri || active.dead) {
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
      onError={handleError}
    />
  );
}
