import { useEffect, useState } from 'react';
import { LayoutAnimation, Platform, Text, TouchableOpacity, UIManager, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Footer, Header } from '@/components/Parts';
import { HourlyBar } from '@/components/HourlyBar';
import { Drawer } from '@/components/Drawer';
import { useAllLocations } from '@/hook/useAllLocations';
import { useLocationWeather } from '@/hook/useLocationWeather';
import { useWeatherSync } from '@/hook/useWeatherSync';
import { BG, INK, MONO } from '@/lib/theme';
import { getVibe, rounded, weatherDescription, weatherIcon } from '@/lib/weather';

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
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((v) => !v);
  };

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: BG }} />;

  // First run: nothing saved yet.
  if (locations.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
        <Header />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <TouchableOpacity
            onPress={() => router.push('/location/Locations')}
            style={{ borderWidth: 2, borderColor: INK, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 28 }}
          >
            <Text style={{ fontFamily: MONO, fontSize: 18, color: INK }}>set a location</Text>
          </TouchableOpacity>
        </View>
        <Footer />
      </SafeAreaView>
    );
  }

  const { current, hourly, daily, location } = data;
  const vibe = getVibe(current.temp, current.weather_code, hourly.slice(1, 4).map((h) => h.weather_code));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
      <Header />

      {/* current weather, large and centred */}
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 84, marginRight: 20 }}>{weatherIcon(current.weather_code)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: MONO, fontSize: 112, lineHeight: 120, fontWeight: '300', color: INK }}>
              {rounded(current.temp)}
            </Text>
            <Text style={{ fontFamily: MONO, fontSize: 18, marginBottom: 20, marginLeft: 4, color: INK }}>deg</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 8 }}>
          <Text style={{ fontFamily: MONO, fontSize: 15, color: INK }}>{weatherDescription(current.weather_code)}</Text>
          <Text style={{ fontFamily: MONO, fontSize: 15, color: INK }}>{vibe}</Text>
        </View>
      </View>

      <HourlyBar hours={hourly} />

      <View style={{ marginTop: 6 }}>
        <Drawer expanded={expanded} onToggle={toggle} daily={daily} name={location?.name ?? ''} />
      </View>

      <Footer />
    </SafeAreaView>
  );
}