import { db } from '../sqlite/db';
import { roundCoord } from '../weather';

const HOURLY = [
  'temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'wind_direction_10m',
  'precipitation', 'snowfall', 'cloud_cover', 'visibility', 'surface_pressure', 'weather_code',
].join(',');

const DAILY = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'wind_speed_10m_max', 'wind_speed_10m_min', 'pressure_msl_max', 'pressure_msl_min',
  'uv_index_max', 'sunrise', 'sunset', 'precipitation_sum',
].join(',');

const buildApiUrl = (lat: number, lon: number) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
  `&hourly=${HOURLY}&daily=${DAILY}&timezone=auto&forecast_days=7`;

/** Fetches the forecast, saves it, and returns the location id. */
export async function syncWeatherData(
  latitude: number,
  longitude: number,
  locationName: string
): Promise<number> {
  const lat = roundCoord(latitude);
  const lon = roundCoord(longitude);

  const response = await fetch(buildApiUrl(lat, lon));
  if (!response.ok) {
    throw new Error(`Open-Meteo returned ${response.status}: ${await response.text()}`);
  }
  const data = await response.json();

  let locationId = 0;

  // withTransactionSync commits on success and rolls back on any throw.
  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO location (name, latitude, longitude, timezone, utc_offset, last_synced)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(latitude, longitude) DO UPDATE SET
         timezone = excluded.timezone,
         utc_offset = excluded.utc_offset,
         last_synced = excluded.last_synced`,
      [locationName, lat, lon, data.timezone, data.utc_offset_seconds ?? 0, Date.now()]
    );

    const row = db.getFirstSync<{ id: number }>(
      'SELECT id FROM location WHERE latitude = ? AND longitude = ?',
      [lat, lon]
    );
    locationId = row!.id;

    // Replace the whole forecast so old hours never pile up.
    db.runSync('DELETE FROM hourly WHERE location_id = ?', [locationId]);
    db.runSync('DELETE FROM day WHERE location_id = ?', [locationId]);

    const h = data.hourly;
    for (let i = 0; i < h.time.length; i++) {
      db.runSync(
        `INSERT INTO hourly
         (location_id, time, temp, wind_speed, wind_direction, humidity, precipitation, snow,
          cloud_cover, visibility, pressure, weather_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          locationId, h.time[i], h.temperature_2m[i], h.wind_speed_10m[i], h.wind_direction_10m[i],
          h.relative_humidity_2m[i], h.precipitation[i], h.snowfall[i], h.cloud_cover[i],
          h.visibility[i], h.surface_pressure[i], h.weather_code[i],
        ]
      );
    }

    const d = data.daily;
    for (let i = 0; i < d.time.length; i++) {
      db.runSync(
        `INSERT INTO day
         (location_id, date, temp_max, temp_min, wind_speed_max, wind_speed_min, pressure_max,
          pressure_min, uv_index, sunrise, sunset, precipitation, weather_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          locationId, d.time[i], d.temperature_2m_max[i], d.temperature_2m_min[i],
          d.wind_speed_10m_max[i], d.wind_speed_10m_min[i], d.pressure_msl_max[i],
          d.pressure_msl_min[i], d.uv_index_max[i], d.sunrise[i], d.sunset[i],
          d.precipitation_sum[i], d.weather_code[i],
        ]
      );
    }
  });

  return locationId;
}