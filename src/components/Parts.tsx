import { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Bounce } from '@/components/Anim';
import { INK, MONO } from '@/lib/theme';

export function Header({ back = false }: { back?: boolean }) {
  const title = { fontFamily: MONO, fontSize: 20, letterSpacing: 1, color: INK };
  if (!back) {
    return <Text style={[title, { paddingVertical: 14 }]}>CLEAN WEATHER</Text>;
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
      <Bounce onPress={() => router.back()} hitSlop={12} scaleTo={0.8}>
        <Feather name="arrow-left" size={24} color={INK} />
      </Bounce>
      <Text style={[title, { flex: 1, textAlign: 'center', marginRight: 24 }]}>CLEAN WEATHER</Text>
    </View>
  );
}

export function Footer() {
  return (
    <Text style={{ textAlign: 'center', fontFamily: MONO, fontSize: 12, color: INK, paddingVertical: 8 }}>
      @ cleanweather.com
    </Text>
  );
}

/** The thin-thick-thin bar. The middle bar stretches when `active`. */
export function Handle({ onPress, active = false }: { onPress?: () => void; active?: boolean }) {
  const mid = useRef(new Animated.Value(100)).current;
  useEffect(() => {
    Animated.spring(mid, { toValue: active ? 150 : 100, friction: 6, tension: 80, useNativeDriver: false }).start();
  }, [active, mid]);

  return (
    <Bounce
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10 }}
    >
      <View style={{ width: 44, height: 2, borderRadius: 2, backgroundColor: INK }} />
      <Animated.View style={{ width: mid, height: 5, borderRadius: 3, backgroundColor: INK }} />
      <View style={{ width: 44, height: 2, borderRadius: 2, backgroundColor: INK }} />
    </Bounce>
  );
}

/** Calendar icon with a day number. */
export function CalChip({ day }: { day: number | string }) {
  return (
    <View
      style={{
        width: 36, height: 36, borderWidth: 1.5, borderColor: INK, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', top: 4, left: 7, right: 7, height: 2, backgroundColor: INK }} />
      <Text style={{ fontFamily: MONO, fontSize: 15, marginTop: 5, color: INK }}>{day}</Text>
    </View>
  );
}

/** The black location dot with a little stem. */
export function Pin() {
  return (
    <View style={{ alignItems: 'center', marginRight: 8 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: INK }} />
      <View style={{ width: 6, height: 7, borderWidth: 1.5, borderColor: INK, borderRadius: 1, marginTop: -2 }} />
    </View>
  );
}