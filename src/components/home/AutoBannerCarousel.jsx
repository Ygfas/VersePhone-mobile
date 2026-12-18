import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Image, FlatList, useWindowDimensions } from 'react-native';

// --- AUTO BANNER CAROUSEL ---
export default function AutoBannerCarousel({ data }) {
  const { width, height: screenHeight } = useWindowDimensions();
  const CAROUSEL_HEIGHT = screenHeight * 0.65;
  const flatListRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef(null);

  const count = data.length;
  const loopData = count ? [...data, ...data, ...data] : [];
  const MID_OFFSET = count;

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (!count) return;
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev + 1;
        const absIndex = MID_OFFSET + (next % count);
        flatListRef.current?.scrollToIndex({ index: absIndex, animated: true });
        return next % count;
      });
    }, 10000);
  }, [clearTimer, MID_OFFSET, count]);

  useEffect(() => {
    if (!count) return;
    const t = setTimeout(() => {
      flatListRef.current?.scrollToIndex({ index: MID_OFFSET, animated: false });
    }, 50);
    startTimer();
    return () => {
      clearTimeout(t);
      clearTimer();
    };
  }, [MID_OFFSET, count, clearTimer, startTimer]);

  const onScrollEnd = (e) => {
    if (!count) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const rawIndex = Math.round(offsetX / width);
    const realIndex = rawIndex % count;
    setActiveIndex(realIndex);

    if (rawIndex < count || rawIndex >= count * 2) {
      const targetIndex = count + realIndex;
      flatListRef.current?.scrollToIndex({ index: targetIndex, animated: false });
    }
    startTimer();
  };

  return (
    <View style={{ width, height: CAROUSEL_HEIGHT, marginBottom: 16 }}>
      <FlatList
        ref={flatListRef}
        data={loopData}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={onScrollEnd}
        onScrollBeginDrag={clearTimer}
        renderItem={({ item }) => (
          <View style={{ width, height: CAROUSEL_HEIGHT, justifyContent: 'center', alignItems: 'center' }}>
            <Image
              source={typeof item.image === 'string' ? { uri: item.image } : item.image}
              style={{ width, height: CAROUSEL_HEIGHT }}
              resizeMode="cover"
            />
          </View>
        )}
      />
      <View style={{
        position: 'absolute', bottom: 10,
        flexDirection: 'row', alignSelf: 'center', gap: 6,
      }}>
        {data.map((_, i) => (
          <View
            key={i}
            style={{
              width: activeIndex === i ? 20 : 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: activeIndex === i ? '#fff' : 'rgba(255,255,255,0.5)',
            }}
          />
        ))}
      </View>
    </View>
  );
}
