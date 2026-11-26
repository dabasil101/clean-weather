import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ExpoLocation from 'expo-location';
import { Footer, Header } from '@/components/Parts';
import { useAllLocations } from '@/hook/useAllLocations';
import { useWeatherSync } from '@/hook/useWeatherSync';
import { db, setSetting } from '@/lib/sqlite/db';
import { BG, FAINT, INK, MONO } from '@/lib/theme';
import { getVibe, rounded, roundCoord, weatherIcon } from '@/lib/weather';

const MAX_LOCATIONS = 3;

type GeoResult = { name: string; admin1?: string; country?: string; latitude: number; longitude: number };

export default function LocationsScreen() {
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
    <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
      <Header back />

      {/* search */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity onPress={() => inputRef.current?.focus()} hitSlop={10}>
          <Feather name="search" size={30} color={INK} />
        </TouchableOpacity>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder="SEARCH LOCATION"
          placeholderTextColor={INK}
          autoCorrect={false}
          style={{
            flex: 1, marginLeft: 12, borderWidth: 1.5, borderColor: INK, borderRadius: 8,
            paddingVertical: 10, textAlign: 'center', fontFamily: MONO, fontSize: 14, color: INK,
          }}
        />
      </View>

      <TouchableOpacity onPress={useCurrentLocation} disabled={isSyncing} style={{ paddingVertical: 14 }}>
        <Text style={{ textAlign: 'center', fontFamily: MONO, fontSize: 16, color: INK }}>
          Tap to use current location
        </Text>
      </TouchableOpacity>

      {showResults ? (
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          {searching && <ActivityIndicator color={INK} style={{ marginTop: 24 }} />}
          {!searching && results.length === 0 && (
            <Text style={{ textAlign: 'center', fontFamily: MONO, color: FAINT, marginTop: 24 }}>
              no results, try another name
            </Text>
          )}
          {results.map((r, i) => (
            <TouchableOpacity
              key={`${r.latitude},${r.longitude},${i}`}
              onPress={() => addLocation(r)}
              disabled={isSyncing}
              style={{
                borderWidth: 2, borderColor: INK, borderRadius: 12, padding: 16, marginBottom: 12,
                opacity: isSyncing ? 0.5 : 1,
              }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 18, color: INK }}>{r.name}</Text>
              <Text style={{ fontFamily: MONO, fontSize: 13, color: FAINT, marginTop: 4 }}>
                {[r.admin1, r.country].filter(Boolean).join(', ')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        // three stacked slots, exactly like the sketch
        <View style={{ flex: 1, borderWidth: 2, borderColor: INK, borderRadius: 14, overflow: 'hidden', marginBottom: 8 }}>
          {Array.from({ length: MAX_LOCATIONS }).map((_, i) => {
            const loc = locations[i];
            const border = { borderTopWidth: i > 0 ? 2 : 0, borderColor: INK };

            if (!loc) {
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => inputRef.current?.focus()}
                  style={[{ flex: 1, alignItems: 'center', justifyContent: 'center' }, border]}
                >
                  <Text style={{ fontFamily: MONO, fontSize: 84, color: INK }}>?</Text>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity key={loc.id} onPress={() => select(loc.id)} style={[{ flex: 1, padding: 12 }, border]}>
                <Text style={{ fontFamily: MONO, fontSize: 16, color: INK }}>
                  {loc.name}
                  {loc.id === selectedId ? '  •' : ''}
                </Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontFamily: MONO, fontSize: 64, fontWeight: '300', color: INK }}>
                    {rounded(loc.current_temp)}
                  </Text>
                  <Text style={{ flex: 1, fontFamily: MONO, fontSize: 14, marginLeft: 8, color: INK }}>
                    {getVibe(loc.current_temp, loc.current_weather_code, loc.upcoming_codes)}
                  </Text>
                  <Text style={{ fontSize: 40, marginRight: 28 }}>{weatherIcon(loc.current_weather_code)}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => confirmRemove(loc.id, loc.name)}
                  hitSlop={12}
                  style={{ position: 'absolute', right: 12, bottom: 12 }}
                >
                  <Feather name="trash-2" size={20} color={INK} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Footer />
    </SafeAreaView>
  );
}