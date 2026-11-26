// import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
// import { router } from 'expo-router';
// import { useState } from 'react';
// import { db } from '@/lib/sqlite/db';
// import { useWeatherSync } from '@/hook/useWeatherSync';

// export default function SearchScreen() {
//   const [searchQuery, setSearchQuery] = useState('');
//   const [searchResults, setSearchResults] = useState<any[]>([]);
//   const { syncLocation, isSyncing } = useWeatherSync();

//   const searchLocation = async () => {
//     if (!searchQuery.trim()) return;

//     try {
//       const response = await fetch(
//         `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5`
//       );
//       const data = await response.json();
//       setSearchResults(data.results || []);
//     } catch (error) {
//       console.error('Search error:', error);
//     }
//   };

//   const addLocation = async (location: any) => {
//     // Check if we already have 3 locations
//     const existingLocations = db.getAllSync('SELECT * FROM location');
//     if (existingLocations.length >= 3) {
//       Alert.alert('Limit Reached', 'You can only add up to 3 locations.');
//       return;
//     }

//     try {
//       await syncLocation(location.latitude, location.longitude, location.name);
//       Alert.alert('Success', `${location.name} added successfully!`);
//       router.back();
//     } catch (error) {
//       Alert.alert('Error', 'Failed to add location');
//     }
//   };

//   return (
//     <View style={{ flex: 1, backgroundColor: '#fff', padding: 20 }}>
//       {/* Header */}
//       <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
//         <TouchableOpacity onPress={() => router.back()}>
//           <Text style={{ fontSize: 24 }}>←</Text>
//         </TouchableOpacity>
//         <Text style={{ flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '300', letterSpacing: 2 }}>
//           CLEAN WEATHER
//         </Text>
//       </View>

//       {/* Search Input */}
//       <View style={{ flexDirection: 'row', marginBottom: 20 }}>
//         <TextInput
//           style={{
//             flex: 1,
//             borderWidth: 1,
//             borderColor: '#000',
//             padding: 12,
//             fontSize: 16,
//             borderRadius: 4,
//           }}
//           placeholder="SEARCH LOCATION"
//           placeholderTextColor="#999"
//           value={searchQuery}
//           onChangeText={setSearchQuery}
//           onSubmitEditing={searchLocation}
//         />
//         <TouchableOpacity
//           onPress={searchLocation}
//           style={{
//             marginLeft: 10,
//             borderWidth: 1,
//             borderColor: '#000',
//             padding: 12,
//             borderRadius: 4,
//           }}
//         >
//           <Text style={{ fontSize: 20 }}>🔍</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Search Results */}
//       {searchResults.map((result, index) => (
//         <TouchableOpacity
//           key={index}
//           onPress={() => addLocation(result)}
//           disabled={isSyncing}
//           style={{
//             borderWidth: 1,
//             borderColor: '#000',
//             padding: 16,
//             marginBottom: 12,
//             borderRadius: 4,
//             opacity: isSyncing ? 0.5 : 1,
//           }}
//         >
//           <Text style={{ fontSize: 18, fontWeight: '500' }}>{result.name}</Text>
//           <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
//             {result.admin1}, {result.country}
//           </Text>
//           <Text style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
//             {result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}
//           </Text>
//         </TouchableOpacity>
//       ))}

//       {searchResults.length === 0 && searchQuery && (
//         <Text style={{ textAlign: 'center', color: '#999', marginTop: 40 }}>
//           No results found. Try a different search.
//         </Text>
//       )}
//     </View>
//   );
// }



import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import Animated, { FadeIn, FadeInDown, FadeInUp, Layout, ZoomIn } from 'react-native-reanimated';

import { db } from '@/lib/sqlite/db';
import { useWeatherSync } from '@/hook/useWeatherSync';

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { syncLocation, isSyncing } = useWeatherSync();

  const searchLocation = async () => {
    if (!searchQuery.trim()) return;

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5`
      );
      const data = await response.json();
      setSearchResults(data.results || []);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const addLocation = async (location: any) => {
    const existingLocations = db.getAllSync('SELECT * FROM location');
    if (existingLocations.length >= 3) {
      Alert.alert('Limit Reached', 'You can only add up to 3 locations.');
      return;
    }

    try {
      await syncLocation(location.latitude, location.longitude, location.name);
      Alert.alert('Success', `${location.name} added successfully!`);
      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to add location');
    }
  };

  return (
    <Animated.View style={{ flex: 1, backgroundColor: '#fff', padding: 20 }}>
      {/* Header — drops in */}
      <Animated.View entering={FadeInDown.duration(400)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ fontSize: 24 }}>←</Text>
        </TouchableOpacity>
        <Text style={{ flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '300', letterSpacing: 2 }}>
          CLEAN WEATHER
        </Text>
      </Animated.View>

      {/* Search Input — slides up */}
      <Animated.View entering={FadeInUp.duration(500).delay(100)} style={{ flexDirection: 'row', marginBottom: 20 }}>
        <TextInput
          style={{
            flex: 1,
            borderWidth: 1,
            borderColor: '#000',
            padding: 12,
            fontSize: 16,
            borderRadius: 4,
          }}
          placeholder="SEARCH LOCATION"
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={searchLocation}
        />
        <TouchableOpacity
          onPress={searchLocation}
          style={{
            marginLeft: 10,
            borderWidth: 1,
            borderColor: '#000',
            padding: 12,
            borderRadius: 4,
          }}
        >
          <Text style={{ fontSize: 20 }}>🔍</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Search Results — staggered fade-in */}
      {searchResults.map((result, index) => (
        <Animated.View
          key={index}
          entering={FadeInUp.duration(400).delay(200 + index * 80)}
          layout={Layout.springify().damping(15)}
        >
          <TouchableOpacity
            onPress={() => addLocation(result)}
            disabled={isSyncing}
            style={{
              borderWidth: 1,
              borderColor: '#000',
              padding: 16,
              marginBottom: 12,
              borderRadius: 4,
              opacity: isSyncing ? 0.5 : 1,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '500' }}>{result.name}</Text>
            <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
              {result.admin1}, {result.country}
            </Text>
            <Text style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
              {result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      ))}

      {/* No results message — fades in */}
      {searchResults.length === 0 && searchQuery && (
        <Animated.Text
          entering={FadeIn.duration(500).delay(300)}
          style={{ textAlign: 'center', color: '#999', marginTop: 40 }}
        >
          No results found. Try a different search.
        </Animated.Text>
      )}
    </Animated.View>
  );
}