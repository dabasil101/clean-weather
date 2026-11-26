import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ExpoLocation from 'expo-location';
import { Bounce, FadeIn, Pulse } from '@/components/Anim';
import { Footer, Header } from '@/components/Parts';
import { WeatherIcon } from '@/components/WeatherIcons';
import { useAllLocations } from '@/hook/useAllLocations';
import { useWeatherSync } from '@/hook/useWeatherSync';
import { db, setSetting } from '@/lib/sqlite/db';
import { MONO, useTheme } from '@/lib/theme';
import { getVibe, rounded, roundCoord } from '@/lib/weather';

const MAX_LOCATIONS = 3;

type GeoResult = { name: string; admin1?: string; country?: string; latitude: number; longitude: number };

export default function LocationsScreen() {
  const { c } = useTheme();
  const { locations, selectedId, removeLocation } = useAllLocations();
  const { syncLocation, isSyncing } = useWeatherSync();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const q = query.trim();
  const showResults = q.length >= 2;

  // Debounced search against Open-Meteo's geocoding API.
  useEffect(() => {
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`
        );
        const json = await res.json();
        if (!cancelled) setResults(json.results ?? []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q]);

  const addLocation = async (loc: { name: string; latitude: number; longitude: number }) => {
    const exists = db.getFirstSync<{ id: number }>(
      'SELECT id FROM location WHERE latitude = ? AND longitude = ?',
      [roundCoord(loc.latitude), roundCoord(loc.longitude)]
    );
    if (!exists && locations.length >= MAX_LOCATIONS) {
      Alert.alert('Limit reached', `You can keep up to ${MAX_LOCATIONS} locations. Remove one to add another.`);
      return;
    }
    const id = await syncLocation(loc.latitude, loc.longitude, loc.name, true);
    if (id == null) {
      Alert.alert("Couldn't add location", 'Check your connection and try again.');
      return;
    }
    setSetting('selected_location_id', String(id));
    router.back();
  };

  const useCurrentLocation = async () => {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow location access to use your current location.');
      return;
    }
    const pos = await ExpoLocation.getCurrentPositionAsync({});
    let name = 'Current location';
    try {
      const [p] = await ExpoLocation.reverseGeocodeAsync(pos.coords);
      name = p?.city ?? p?.subregion ?? p?.region ?? name;
    } catch {}
    addLocation({ name, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
  };

  const select = (id: number) => {
    setSetting('selected_location_id', String(id));
    router.back();
  };

  const confirmRemove = (id: number, name: string) =>
    Alert.alert('Remove location', `Remove ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeLocation(id) },
    ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: 20 }}>
      <Header back />

      {/* search */}
      <FadeIn delay={50} distance={-14}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Bounce onPress={() => inputRef.current?.focus()} hitSlop={10} scaleTo={0.8}>
            <Feather name="search" size={30} color={c.ink} />
          </Bounce>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="SEARCH LOCATION"
            placeholderTextColor={c.faint}
            autoCorrect={false}
            style={{
              flex: 1, marginLeft: 12, borderWidth: 1.5, borderColor: c.ink, borderRadius: 8,
              paddingVertical: 10, textAlign: 'center', fontFamily: MONO, fontSize: 14, color: c.ink,
            }}
          />
        </View>
      </FadeIn>

      <FadeIn delay={150}>
        <Bounce onPress={useCurrentLocation} disabled={isSyncing} style={{ paddingVertical: 14 }} scaleTo={0.97}>
          <Text style={{ textAlign: 'center', fontFamily: MONO, fontSize: 16, color: c.ink }}>
            Tap to use current location
          </Text>
        </Bounce>
      </FadeIn>

      {showResults ? (
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          {searching && <ActivityIndicator color={c.ink} style={{ marginTop: 24 }} />}
          {!searching && results.length === 0 && (
            <FadeIn>
              <Text style={{ textAlign: 'center', fontFamily: MONO, color: c.faint, marginTop: 24 }}>
                no results, try another name
              </Text>
            </FadeIn>
          )}
          {results.map((r, i) => (
            <FadeIn key={`${r.latitude},${r.longitude},${i}`} delay={i * 70} distance={22}>
              <Bounce
                onPress={() => addLocation(r)}
                disabled={isSyncing}
                scaleTo={0.97}
                style={{
                  borderWidth: 2, borderColor: c.ink, borderRadius: 12, padding: 16, marginBottom: 12,
                  opacity: isSyncing ? 0.5 : 1,
                }}
              >
                <Text style={{ fontFamily: MONO, fontSize: 18, color: c.ink }}>{r.name}</Text>
                <Text style={{ fontFamily: MONO, fontSize: 13, color: c.faint, marginTop: 4 }}>
                  {[r.admin1, r.country].filter(Boolean).join(', ')}
                </Text>
              </Bounce>
            </FadeIn>
          ))}
        </ScrollView>
      ) : (
        // three stacked slots; each slides in from the right
        <View style={{ flex: 1, borderWidth: 2, borderColor: c.ink, borderRadius: 14, overflow: 'hidden', marginBottom: 8 }}>
          {Array.from({ length: MAX_LOCATIONS }).map((_, i) => {
            const loc = locations[i];
            const border = { borderTopWidth: i > 0 ? 2 : 0, borderColor: c.ink };

            if (!loc) {
              return (
                <FadeIn key={i} kind="right" distance={60} delay={250 + i * 120} style={{ flex: 1 }}>
                  <Bounce
                    onPress={() => inputRef.current?.focus()}
                    scaleTo={0.98}
                    outerStyle={{ flex: 1 }}
                    style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, border]}
                  >
                    <Pulse>
                      <Text style={{ fontFamily: MONO, fontSize: 84, color: c.ink }}>?</Text>
                    </Pulse>
                  </Bounce>
                </FadeIn>
              );
            }

            return (
              <FadeIn key={loc.id} kind="right" distance={60} delay={250 + i * 120} style={{ flex: 1 }}>
                <Bounce onPress={() => select(loc.id)} scaleTo={0.98} outerStyle={{ flex: 1 }} style={[{ flex: 1, padding: 12 }, border]}>
                  <Text style={{ fontFamily: MONO, fontSize: 16, color: c.ink }}>
                    {loc.name}
                    {loc.id === selectedId ? '  •' : ''}
                  </Text>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontFamily: MONO, fontSize: 64, fontWeight: '300', color: c.ink }}>
                      {rounded(loc.current_temp)}
                    </Text>
                    <Text style={{ flex: 1, fontFamily: MONO, fontSize: 14, marginLeft: 8, color: c.ink }}>
                      {getVibe(loc.current_temp, loc.current_weather_code, loc.upcoming_codes)}
                    </Text>
                    <View style={{ marginRight: 28 }}>
                      <WeatherIcon code={loc.current_weather_code} size={40} strokeWidth={1.5} />
                    </View>
                  </View>
                  <Bounce
                    onPress={() => confirmRemove(loc.id, loc.name)}
                    hitSlop={12}
                    scaleTo={0.7}
                    outerStyle={{ position: 'absolute', right: 12, bottom: 12 }}
                  >
                    <Feather name="trash-2" size={20} color={c.ink} />
                  </Bounce>
                </Bounce>
              </FadeIn>
            );
          })}
        </View>
      )}

      <Footer />
    </SafeAreaView>
  );
}