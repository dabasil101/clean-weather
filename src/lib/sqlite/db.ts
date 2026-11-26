import * as SQLite from 'expo-sqlite';
import { WMO_CODES } from '../weather';

// New file name on purpose: the old DB had no UNIQUE constraint, no utc_offset and no last_synced.
export const db = SQLite.openDatabaseSync('clean_weather_v2.db');

export type Location = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset: number; // seconds
  last_synced: number | null; // epoch ms
};

export type Hourly = {
  location_id: number;
  time: string;
  temp: number | null;
  wind_speed: number | null;
  wind_direction: number | null;
  humidity: number | null;
  precipitation: number | null;
  snow: number | null;
  cloud_cover: number | null;
  visibility: number | null;
  pressure: number | null;
  weather_code: number | null;
};

export type Daily = {
  location_id: number;
  date: string;
  temp_max: number | null;
  temp_min: number | null;
  wind_speed_max: number | null;
  wind_speed_min: number | null;
  pressure_max: number | null;
  pressure_min: number | null;
  uv_index: number | null;
  sunrise: string | null;
  sunset: string | null;
  precipitation: number | null;
  weather_code: number | null;
};

const schema = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS location (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    latitude    REAL NOT NULL,
    longitude   REAL NOT NULL,
    timezone    TEXT NOT NULL,
    utc_offset  INTEGER NOT NULL DEFAULT 0,
    last_synced INTEGER,
    UNIQUE (latitude, longitude)
  );

  CREATE TABLE IF NOT EXISTS weather_code (
    code        INTEGER PRIMARY KEY,
    description TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS hourly (
    location_id    INTEGER NOT NULL REFERENCES location(id) ON DELETE CASCADE,
    time           TEXT NOT NULL,
    temp           REAL,
    wind_speed     REAL,
    wind_direction INTEGER,
    humidity       INTEGER,
    precipitation  REAL,
    snow           REAL,
    cloud_cover    INTEGER,
    visibility     REAL,
    pressure       REAL,
    weather_code   INTEGER REFERENCES weather_code(code),
    PRIMARY KEY (location_id, time)
  );

  CREATE TABLE IF NOT EXISTS day (
    location_id    INTEGER NOT NULL REFERENCES location(id) ON DELETE CASCADE,
    date           TEXT NOT NULL,
    temp_max       REAL,
    temp_min       REAL,
    wind_speed_max REAL,
    wind_speed_min REAL,
    pressure_max   REAL,
    pressure_min   REAL,
    uv_index       REAL,
    sunrise        TEXT,
    sunset         TEXT,
    precipitation  REAL,
    weather_code   INTEGER REFERENCES weather_code(code),
    PRIMARY KEY (location_id, date)
  );

  CREATE TABLE IF NOT EXISTS setting (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

export const initializeDatabase = () => {
  try {
    db.execSync(schema);
    for (const [code, description] of Object.entries(WMO_CODES)) {
      db.runSync('INSERT OR IGNORE INTO weather_code (code, description) VALUES (?, ?)', [
        Number(code),
        description,
      ]);
    }
    console.log('database initialize successfully');
  } catch (error) {
    console.log('error initialize database', error);
  }
};

export const getSetting = (key: string): string | null =>
  db.getFirstSync<{ value: string }>('SELECT value FROM setting WHERE key = ?', [key])?.value ?? null;

export const setSetting = (key: string, value: string) =>
  db.runSync(
    'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );

// Runs once, the moment anything imports this file. That guarantees the tables exist
// before any screen's first query (child effects run BEFORE a parent layout's effect).
initializeDatabase();