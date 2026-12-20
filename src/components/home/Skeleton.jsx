import React, { useState, useEffect } from 'react';
import { Animated } from 'react-native';

// --- SKELETON SHIMMER (placeholder saat konten masih load) ---
export default function Skeleton({ className = '' }) {
  const [pulse] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.65, duration: 350, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{ opacity: pulse }}
      className={`bg-[#D9E8F9] dark:bg-[#334155] rounded-[8px] ${className}`}
    />
  );
}
