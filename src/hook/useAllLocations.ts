import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { db, getSetting, type Location } from '@/lib/sqlite/db';
import { localNowHourIso } from '@/lib/weather';

export type LocationWithCurrent = Location & {
  current_temp: number | null;
  current_weather_code: number | null;
  upcoming_codes: (number | null)[];
};

export function useAllLocations() {
  const [locations, setLocations] = useState<LocationWithCurrent[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(() => {
    try {
      const rows = db.getAllSync<Location>('SELECT * FROM location ORDER BY id ASC');

      const withCurrent = rows.map((l) => {
        const hours = db.getAllSync<{ temp: number | null; weather_code: number | null }>(
          'SELECT temp, weather_code FROM hourly WHERE location_id = ? AND time >= ? ORDER BY time ASC LIMIT 4',
          [l.id, localNowHourIso(l.utc_offset)]
        );
        return {
          ...l,
          current_temp: hours[0]?.temp ?? null,
          current_weather_code: hours[0]?.weather_code ?? null,
          upcoming_codes: hours.slice(1).map((h) => h.weather_code),
        };
      });

      setLocations(withCurrent);

      const saved = Number(getSetting('selected_location_id'));
      const selected = withCurrent.find((l) => l.id === saved) ?? withCurrent[0] ?? null;
      setSelectedId(selected?.id ?? null);
    } catch (error) {
      console.error('Error fetching locations:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Re-read every time the screen gains focus (so Home updates after you add/switch a location).
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const removeLocation = (id: number) => {
    db.runSync('DELETE FROM location WHERE id = ?', [id]); // hourly/day rows cascade
    refetch();
  };

  return { locations, selectedId, loading, refetch, removeLocation };
}