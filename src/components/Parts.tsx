import { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Moon, Sun } from 'lucide-react-native';
import { Bounce } from '@/components/Anim';
import { MONO, useTheme } from '@/lib/theme';

/** Sun/moon button. The icon spins into place and the whole screen cross-fades. */
export function ThemeToggle() {
  const { c, mode, toggle } = useTheme();
  const rot = useRef(new Animated.Value(1)).current;

  const onPress = () => {
    rot.setValue(0);
    Animated.timing(rot, { toValue: 1, duration: 550, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
    toggle();
  };

  return (
    <Bounce onPress={onPress} hitSlop={12} scaleTo={0.75}>
      <Animated.View style={{ transform: [{ rotate: rot.interpolate({ inputRange: [0, 1], outputRange: ['-200deg', '0deg'] }) }] }}>
        {mode === 'light' ? <Moon size={24} color={c.ink} strokeWidth={1.75} /> : <Sun size={24} color={c.ink} strokeWidth={1.75} />}
      </Animated.View>
    </Bounce>
  );
}

export function Header({ back = false }: { back?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
      {back && (
        <Bounce onPress={() => router.back()} hitSlop={12} scaleTo={0.8}>
          <Feather name="arrow-left" size={24} color={c.ink} />
        </Bounce>
      )}
      <Text
        style={{
          flex: 1, fontFamily: MONO, fontSize: 20, letterSpacing: 1, color: c.ink,
          textAlign: back ? 'center' : 'left',
        }}
      >
        CLEAN WEATHER
      </Text>
      <ThemeToggle />
    </View>
  );
}

export function Footer() {
  const { c } = useTheme();
  return (
    <Text style={{ textAlign: 'center', fontFamily: MONO, fontSize: 12, color: c.ink, paddingVertical: 8 }}>
      @ cleanweather.com
    </Text>
  );
}

/** The thin-thick-thin bar. The middle bar stretches when `active`. */
export function Handle({ onPress, active = false }: { onPress?: () => void; active?: boolean }) {
  const { c } = useTheme();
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
      <View style={{ width: 44, height: 2, borderRadius: 2, backgroundColor: c.ink }} />
      <Animated.View style={{ width: mid, height: 5, borderRadius: 3, backgroundColor: c.ink }} />
      <View style={{ width: 44, height: 2, borderRadius: 2, backgroundColor: c.ink }} />
    </Bounce>
  );
}

/** Calendar icon with a day number. */
export function CalChip({ day }: { day: number | string }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: 36, height: 36, borderWidth: 1.5, borderColor: c.ink, borderRadius: 8,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', top: 4, left: 7, right: 7, height: 2, backgroundColor: c.ink }} />
      <Text style={{ fontFamily: MONO, fontSize: 15, marginTop: 5, color: c.ink }}>{day}</Text>
    </View>
  );
}

/** The location dot with a little stem. */
export function Pin() {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', marginRight: 8 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c.ink }} />
      <View style={{ width: 6, height: 7, borderWidth: 1.5, borderColor: c.ink, borderRadius: 1, marginTop: -2 }} />
    </View>
  );
}