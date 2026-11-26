import { useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, LayoutAnimation, PanResponder, Platform, Text, UIManager, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { RefreshCw } from 'lucide-react-native';
import { Bounce, CountUp, FadeIn, Float, Pulse, Rain } from '@/components/Anim';
import { Footer, Header } from '@/components/Parts';
import { HourlyBar } from '@/components/HourlyBar';
import { Drawer } from '@/components/Drawer';
import { WeatherIcon } from '@/components/WeatherIcons';
import { useAllLocations } from '@/hook/useAllLocations';
import { useLocationWeather } from '@/hook/useLocationWeather';
import { useWeatherSync } from '@/hook/useWeatherSync';
import { FONT, MONO, useTheme } from '@/lib/theme';
import { getVibe, isRainy, weatherDescription } from '@/lib/weather';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Pull-to-refresh tuning. Lower items travel further and rebound looser, so they "fall" one after another.
const KEYS = ['icon', 'num', 'desc', 'vibe', 'hourly'] as const;
type Key = (typeof KEYS)[number];
const FACTOR: Record<Key, number> = { icon: 0.7, num: 1, desc: 1.3, vibe: 1.65, hourly: 0.3 };
const FRICTION: Record<Key, number> = { icon: 6, num: 5, desc: 4, vibe: 3, hourly: 8 };
const MAX_PULL = 170;
const TRIGGER = 85;
const HOLD = 70;

export default function HomeScreen() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const { locations, selectedId, loading } = useAllLocations();
  const { data, refetch } = useLocationWeather(selectedId);
  const { syncLocation } = useWeatherSync();
  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tick, setTick] = useState(0); // bumps after each refresh to replay the entrance animations

  // ---------- pull-down animation values ----------
  const pull = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const vals = useRef(
    Object.fromEntries(KEYS.map((k) => [k, new Animated.Value(0)])) as Record<Key, Animated.Value>
  ).current;

  const setPull = (p: number) => {
    pull.setValue(p);
    KEYS.forEach((k) => vals[k].setValue(p * FACTOR[k]));
  };
  const settle = (to: number) => {
    Animated.spring(pull, { toValue: to, friction: 6, tension: 90, useNativeDriver: true }).start();
    KEYS.forEach((k) =>
      Animated.spring(vals[k], {
        toValue: to * FACTOR[k], friction: FRICTION[k], tension: 110, useNativeDriver: true,
      }).start()
    );
  };

  const doRefresh = async () => {
    setRefreshing(true);
    settle(HOLD); // items drop and hang while the spinner shows
    const started = Date.now();
    const loc = locations.find((l) => l.id === selectedId);
    if (loc) await syncLocation(loc.latitude, loc.longitude, loc.name, true);
    refetch();
    const left = Math.max(0, 1200 - (Date.now() - started));
    setTimeout(() => {
      setTick((t) => t + 1);
      setRefreshing(false);
      settle(0); // everything bounces back up
    }, left);
  };

  const live = useRef({ refreshing: false, refresh: doRefresh });
  live.current = { refreshing, refresh: doRefresh };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) =>
        !live.current.refreshing && g.dy > 10 && g.dy > Math.abs(g.dx) * 1.6,
      onPanResponderMove: (_, g) => setPull(MAX_PULL * (1 - Math.exp(-Math.max(g.dy, 0) / 260))),
      onPanResponderRelease: (_, g) => {
        const p = MAX_PULL * (1 - Math.exp(-Math.max(g.dy, 0) / 260));
        if (p >= TRIGGER) live.current.refresh();
        else settle(0);
      },
      onPanResponderTerminate: () => settle(0),
    })
  ).current;

  // spinner loop while refreshing
  useEffect(() => {
    if (!refreshing) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [refreshing, spin]);

  // Refresh the selected location when it changes (skipped automatically if synced < 5 min ago).
  useEffect(() => {
    const loc = locations.find((l) => l.id === selectedId);
    if (!loc) return;
    syncLocation(loc.latitude, loc.longitude, loc.name).then(() => refetch());
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
    setExpanded((v) => !v);
  };

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} />;

  // First run: nothing saved yet.
  if (locations.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: 20 }}>
        <Header />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Pulse>
            <Bounce
              onPress={() => router.push('/locations')}
              style={{ borderWidth: 2, borderColor: c.ink, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 28 }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 18, color: c.ink }}>set a location</Text>
            </Bounce>
          </Pulse>
        </View>
        <Footer />
      </SafeAreaView>
    );
  }

  const { current, hourly, daily, location } = data;
  const upcoming = hourly.slice(1, 4).map((h) => h.weather_code);
  const vibe = getVibe(current.temp, current.weather_code, upcoming);
  const raining = isRainy(current.weather_code);
  const soon = !raining && upcoming.some(isRainy);

  const numSize = Math.min(width * 0.6, 250);
  const slide = (k: Key) => ({ transform: [{ translateY: vals[k] }] });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: 20 }}>
      <Rain mode={raining ? 'rain' : soon ? 'soon' : null} />

      <FadeIn distance={-12}>
        <Header />
      </FadeIn>

      <View style={{ flex: 1 }} {...pan.panHandlers}>
        {/* refresh indicator: revealed in the gap as the items fall */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center',
            opacity: pull.interpolate({ inputRange: [0, 50], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: pull.interpolate({ inputRange: [0, MAX_PULL], outputRange: [-24, 36] }) }],
          }}
        >
          <Animated.View
            style={{
              transform: [
                { rotate: pull.interpolate({ inputRange: [0, MAX_PULL], outputRange: ['0deg', '300deg'] }) },
                { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
              ],
            }}
          >
            <RefreshCw size={24} color={c.ink} strokeWidth={1.75} />
          </Animated.View>
        </Animated.View>

        {/* hero: huge number on top, icon partly behind it */}
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ height: numSize * 1.05, justifyContent: 'center' }}>
            <Animated.View style={[{ position: 'absolute', left: -numSize * 0.06, top: numSize * 0.12 }, slide('icon')]}>
              <FadeIn kind="pop" retrigger={`${selectedId}-${current.weather_code}-${tick}`}>
                <Float>
                  <View style={{ opacity: 0.55 }}>
                    <WeatherIcon code={current.weather_code} size={numSize * 0.95} strokeWidth={1} />
                  </View>
                </Float>
              </FadeIn>
            </Animated.View>

            <Animated.View style={[{ alignItems: 'flex-end' }, slide('num')]}>
              <CountUp
                key={tick}
                value={current.temp == null ? null : Math.round(current.temp)}
                style={{
                  fontFamily: FONT.number, fontSize: numSize, lineHeight: numSize * 1.02, color: c.ink,
                  includeFontPadding: false,
                }}
              />
              <Text style={{ fontFamily: MONO, fontSize: 16, color: c.ink, marginTop: -numSize * 0.04, marginRight: 6 }}>
                deg
              </Text>
            </Animated.View>
          </View>

          {/* two lines on different levels, different fonts, one italic */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 6 }}>
            <Animated.View style={[{ marginTop: 36 }, slide('desc')]}>
              <FadeIn delay={350} retrigger={`${selectedId}-${current.weather_code}-${tick}`}>
                <Text style={{ fontFamily: FONT.mono, fontSize: 15, color: c.ink }}>
                  {weatherDescription(current.weather_code)}
                </Text>
              </FadeIn>
            </Animated.View>

            <Animated.View style={slide('vibe')}>
              <FadeIn delay={500} retrigger={`${selectedId}-${vibe}-${tick}`}>
                <Text style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 19, color: c.ink }}>
                  {vibe}
                </Text>
              </FadeIn>
            </Animated.View>
          </View>
        </View>

        <Animated.View style={slide('hourly')}>
          <HourlyBar hours={hourly} animKey={`${selectedId}-${tick}`} />
        </Animated.View>

        <FadeIn delay={600} distance={50} style={{ marginTop: 6 }}>
          <Drawer expanded={expanded} onToggle={toggle} daily={daily} name={location?.name ?? ''} />
        </FadeIn>
      </View>

      <Footer />
    </SafeAreaView>
  );
}