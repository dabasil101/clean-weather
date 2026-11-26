import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, Dimensions, Easing, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle,
} from 'react-native';
import { useTheme } from '@/lib/theme';

/** Fade + slide (or pop) in. Replays whenever `retrigger` changes. */
export function FadeIn({
  children, delay = 0, kind = 'up', distance = 18, duration = 450, retrigger, style,
}: {
  children: ReactNode;
  delay?: number;
  kind?: 'up' | 'right' | 'pop';
  distance?: number;
  duration?: number;
  retrigger?: unknown;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    v.setValue(0);
    const move =
      kind === 'pop'
        ? Animated.spring(v, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true })
        : Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const anim = Animated.sequence([Animated.delay(delay), move]);
    anim.start();
    return () => anim.stop();
  }, [retrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const transform =
    kind === 'pop'
      ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }]
      : kind === 'right'
      ? [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }]
      : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }];

  return <Animated.View style={[style, { opacity, transform }]}>{children}</Animated.View>;
}

/** Springy press feedback. `outerStyle` = layout of the touch area, `style` = look of the content. */
export function Bounce({
  children, onPress, style, outerStyle, disabled, hitSlop, scaleTo = 0.95,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  outerStyle?: StyleProp<ViewStyle>;
  disabled?: boolean;
  hitSlop?: number | { top?: number; bottom?: number; left?: number; right?: number };
  scaleTo?: number;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (x: number) =>
    Animated.spring(s, { toValue: x, friction: 5, tension: 220, useNativeDriver: true }).start();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlop}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
      style={outerStyle}
    >
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Gentle endless bob + tilt. */
export function Float({ children, amplitude = 6, duration = 2600 }: { children: ReactNode; amplitude?: number; duration?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [duration, v]);

  return (
    <Animated.View
      style={{
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-amplitude, amplitude] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Slow heartbeat, used for the "?" slot. */
export function Pulse({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v]);

  return (
    <Animated.View
      style={{
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Number that rolls up/down to its new value. Remount (change `key`) to replay from 0. */
export function CountUp({ value, style, duration = 900 }: { value: number | null; style?: StyleProp<TextStyle>; duration?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = v.addListener(({ value: x }) => setShown(Math.round(x)));
    return () => v.removeListener(id);
  }, [v]);

  useEffect(() => {
    if (value == null) return;
    Animated.timing(v, { toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, duration, v]);

  return (
    <Text allowFontScaling={false} style={style}>
      {value == null ? '--' : shown}
    </Text>
  );
}

/** Thin rain streaks. 'rain' = full shower, 'soon' = a few drops as a warning. */
function Drop({ x, delay, duration, len, height, opacity }: { x: number; delay: number; duration: number; len: number; height: number; opacity: number }) {
  const { c } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true })),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, v]);

  return (
    <Animated.View
      style={{
        position: 'absolute', left: `${x}%`, top: 0, width: 1.5, height: len, borderRadius: 1,
        backgroundColor: c.ink, opacity,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-len, height] }) }],
      }}
    />
  );
}

export function Rain({ mode }: { mode: 'rain' | 'soon' | null }) {
  const height = Dimensions.get('window').height;
  const drops = useMemo(
    () =>
      Array.from({ length: 24 }).map(() => ({
        x: Math.random() * 100,
        delay: Math.random() * 1500,
        duration: 700 + Math.random() * 700,
        len: 14 + Math.random() * 16,
      })),
    []
  );
  if (!mode) return null;
  const count = mode === 'rain' ? 24 : 9;
  const opacity = mode === 'rain' ? 0.18 : 0.12;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {drops.slice(0, count).map((d, i) => (
        <Drop key={i} {...d} height={height} opacity={opacity} />
      ))}
    </View>
  );
}