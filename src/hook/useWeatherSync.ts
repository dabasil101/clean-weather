import { useState } from 'react';
import { syncWeatherData } from '@/lib/server/server';
import { db } from '@/lib/sqlite/db';
import { roundCoord } from '@/lib/weather';

const FRESHNESS_MS = 5 * 60 * 1000;

export function useWeatherSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Returns the location id, or null if the sync failed. */
  const syncLocation = async (
    latitude: number,
    longitude: number,
    locationName: string,
    force = false
  ): Promise<number | null> => {
    try {
      setIsSyncing(true);
      setError(null);

      const existing = db.getFirstSync<{ id: number; last_synced: number | null }>(
        'SELECT id, last_synced FROM location WHERE latitude = ? AND longitude = ?',
        [roundCoord(latitude), roundCoord(longitude)]
      );

      if (!force && existing?.last_synced && Date.now() - existing.last_synced < FRESHNESS_MS) {
        return existing.id; // fresh enough, skip the network
      }

      return await syncWeatherData(latitude, longitude, locationName);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg);
      console.error('Sync failed:', msg);
      return null;
    } finally {
      setIsSyncing(false);
    }
  };

  return { syncLocation, isSyncing, error };
}