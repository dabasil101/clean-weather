import { useEffect, useState } from 'react';
import { LayoutAnimation, Platform, Text, UIManager, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Bounce, CountUp, FadeIn, Float, Pulse, Rain } from '@/components/Anim';
import { Footer, Header } from '@/components/Parts';
import { HourlyBar } from '@/components/HourlyBar';
import { Drawer } from '@/components/Drawer';
import { useAllLocations } from '@/hook/useAllLocations';
import { useLocationWeather } from '@/hook/useLocationWeather';
import { useWeatherSync } from '@/hook/useWeatherSync';
import { BG, INK, MONO } from '@/lib/theme';
import { getVibe, isRainy, weatherDescription, weatherIcon } from '@/lib/weather';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HomeScreen() {
  const { locations, selectedId, loading } = useAllLocations();
  const { data, refetch } = useLocationWeather(selectedId);
  const { syncLocation } = useWeatherSync();
  const [expanded, setExpanded] = useState(false);

  // Refresh the selected location (skipped automatically if synced < 5 min ago).
  useEffect(() => {
    const loc = locations.find((l) => l.id === selectedId);
    if (!loc) return;
    syncLocation(loc.latitude, loc.longitude, loc.name).then(() => refetch());
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
    setExpanded((v) => !v);
  };

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: BG }} />;

  // First run: nothing saved yet.
  if (locations.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
        <Header />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Pulse>
            <Bounce
              onPress={() => router.push('/Locations')}
              style={{ borderWidth: 2, borderColor: INK, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 28 }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 18, color: INK }}>set a location</Text>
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
      <Rain mode={raining ? 'rain' : soon ? 'soon' : null} />

      <FadeIn distance={-12}>
        <Header />
      </FadeIn>

      {/* current weather, large and centred */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <FadeIn kind="pop" retrigger={`${selectedId}-${current.weather_code}`} style={{ marginRight: 20 }}>
            <Float>
              <Text style={{ fontSize: 84 }}>{weatherIcon(current.weather_code)}</Text>
            </Float>
          </FadeIn>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <CountUp
              value={current.temp == null ? null : Math.round(current.temp)}
              style={{ fontFamily: MONO, fontSize: 112, lineHeight: 120, fontWeight: '300', color: INK }}
            />
            <Text style={{ fontFamily: MONO, fontSize: 18, marginBottom: 20, marginLeft: 4, color: INK }}>deg</Text>
          </View>
        </View>

        <FadeIn
          delay={350}
          retrigger={`${selectedId}-${vibe}`}
          style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 8 }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 15, color: INK }}>{weatherDescription(current.weather_code)}</Text>
          <Text style={{ fontFamily: MONO, fontSize: 15, color: INK }}>{vibe}</Text>
        </FadeIn>
      </View>

      <HourlyBar hours={hourly} animKey={selectedId} />

      <FadeIn delay={600} distance={50} style={{ marginTop: 6 }}>
        <Drawer expanded={expanded} onToggle={toggle} daily={daily} name={location?.name ?? ''} />
      </FadeIn>

      <Footer />
    </SafeAreaView>
  );
}