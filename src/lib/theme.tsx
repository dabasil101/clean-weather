import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { getSetting, setSetting } from '@/lib/sqlite/db';

export type Mode = 'light' | 'dark';
export type Colors = { bg: string; ink: string; muted: string; faint: string };

export const PALETTES: Record<Mode, Colors> = {
  light: { bg: '#ffffff', ink: '#000000', muted: '#666666', faint: '#999999' },
  dark: { bg: '#000000', ink: '#ffffff', muted: '#aaaaaa', faint: '#777777' },
};

export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

// Three families on purpose: a chunky sans for the number, mono for labels, serif (italic) for the aside.
// Swap any of these for a custom font later (expo-font / @expo-google-fonts).
export const FONT = {
  number: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium', default: 'sans-serif' }),
  mono: MONO,
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
};

type ThemeValue = { c: Colors; mode: Mode; toggle: () => void };

const ThemeContext = createContext<ThemeValue>({ c: PALETTES.light, mode: 'light', toggle: () => {} });
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => (getSetting('theme') === 'dark' ? 'dark' : 'light'));
  const [veil, setVeil] = useState(PALETTES.light.bg);
  const fade = useRef(new Animated.Value(0)).current;

  const toggle = useCallback(() => {
    const next: Mode = mode === 'light' ? 'dark' : 'light';
    // A veil in the OLD background colour covers the swap, then fades away: a smooth cross-fade.
    setVeil(PALETTES[mode].bg);
    fade.setValue(1);
    setMode(next);
    setSetting('theme', next);
    Animated.timing(fade, { toValue: 0, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [mode, fade]);

  const value = useMemo(() => ({ c: PALETTES[mode], mode, toggle }), [mode, toggle]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={{ flex: 1, backgroundColor: PALETTES[mode].bg }}>
        {children}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: veil, opacity: fade }]}
        />
      </View>
    </ThemeContext.Provider>
  );
}