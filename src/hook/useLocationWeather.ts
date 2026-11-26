import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { db, type Daily, type Hourly, type Location } from '@/lib/sqlite/db';
import { localNowHourIso } from '@/lib/weather';

export type LocationWeatherData = {
  location: Location | null;
  current: {
    temp: number | null;
    weather_code: number | null;
    humidity: number | null;
    wind_speed: number | null;
    pressure: number | null;
  };
  hourly: Hourly[];
  daily: Daily[];
};

const EMPTY: LocationWeatherData = {
  location: null,
  current: { temp: null, weather_code: null, humidity: null, wind_speed: null, pressure: null },
  hourly: [],
  daily: [],
};

export function useLocationWeather(locationId: number | null) {
  const [data, setData] = useState<LocationWeatherData>(EMPTY);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(() => {
    if (locationId == null) {
      setData(EMPTY);
      setLoading(false);
      return;
    }
    try {
      const location = db.getFirstSync<Location>('SELECT * FROM location WHERE id = ?', [locationId]);
      if (!location) {
        setData(EMPTY);
        return;
      }

      const hourly = db.getAllSync<Hourly>(
        'SELECT * FROM hourly WHERE location_id = ? AND time >= ? ORDER BY time ASC LIMIT 24',
        [locationId, localNowHourIso(location.utc_offset)]
      );
      const daily = db.getAllSync<Daily>(
        'SELECT * FROM day WHERE location_id = ? ORDER BY date ASC LIMIT 7',
        [locationId]
      );
      const now = hourly[0];

      setData({
        location,
        current: {
          temp: now?.temp ?? null,
          weather_code: now?.weather_code ?? null,
          humidity: now?.humidity ?? null,
          wind_speed: now?.wind_speed ?? null,
          pressure: now?.pressure ?? null,
        },
        hourly,
        daily,
      });
    } catch (error) {
      console.error('Error fetching location weather:', error);
    } finally {
      setLoading(false);
    }
  }, [locationId]);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  return { data, loading, refetch };
}