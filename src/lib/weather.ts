// Pure helpers: no database imports here (db.ts imports this file).

// export const WMO_CODES: Record<number, string> = {
//   0: 'clear sky',
//   1: 'mainly clear',
//   2: 'partly cloudy',
//   3: 'overcast',
//   45: 'foggy',
//   48: 'rime fog',
//   51: 'light drizzle',
//   53: 'drizzle',
//   55: 'dense drizzle',
//   56: 'freezing drizzle',
//   57: 'freezing drizzle',
//   61: 'light rain',
//   63: 'rain',
//   65: 'heavy rain',
//   66: 'freezing rain',
//   67: 'freezing rain',
//   71: 'light snow',
//   73: 'snow',
//   75: 'heavy snow',
//   77: 'snow grains',
//   80: 'rain showers',
//   81: 'rain showers',
//   82: 'violent showers',
//   85: 'snow showers',
//   86: 'heavy snow showers',
//   95: 'thunderstorm',
//   96: 'thunderstorm, hail',
//   99: 'thunderstorm, hail',
// };

export const WMO_CODES: Record<number, string> = {
  0: 'Unblemished Skies',
  1: 'Sunlit Horizons',
  2: 'Dappled Clouds',
  3: 'Blanketed in Grey',
  45: 'Shrouded in Mist',
  48: 'Frostbound Veil',
  51: 'Whispering Drizzle',
  53: 'Steady Drizzle',
  55: 'Relentless Drizzle',
  56: 'Liquid Glass',
  57: 'Shattering Frost',
  61: 'Gentle Cascade',
  63: 'Falling Skies',
  65: 'Torrential Deluge',
  66: 'Glacial Rain',
  67: 'Frozen Deluge',
  71: 'Gentle Flurries',
  73: 'Winter’s Breath',
  75: 'Heavy Snowfall',
  77: 'Diamond Dust',
  80: 'Fleeting Showers',
  81: 'Sudden Downpour',
  82: 'Skies Unleashed',
  85: 'Passing Flurries',
  86: 'Whiteout Showers',
  95: 'Skies Raging',
  96: 'Thunder & Hail',
  99: 'Wrath of the Storm',
};

export const weatherDescription = (code: number | null) =>
  code == null ? 'unknown' : WMO_CODES[code] ?? 'unknown';

export function weatherIcon(code: number | null): string {
  if (code == null) return '·';
  if (code <= 1) return '☀️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 57) return '🌦️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  if (code <= 86) return '🌨️';
  return '⛈️';
}

export const isRainy = (code: number | null) =>
  code != null && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95);

export const isSnowy = (code: number | null) =>
  code != null && ((code >= 71 && code <= 77) || code === 85 || code === 86);

/** The little line next to the description, like "its about to rain !" in the sketch. */
export function getVibe(temp: number | null, code: number | null, upcoming: (number | null)[]) {
  if (isRainy(code)) return 'its raining';
  if (isSnowy(code)) return 'its snowing';
  if (upcoming.some(isRainy)) return 'its about to rain !';
  if (temp != null && temp >= 30) return 'its scotching out there !';
  if (temp != null && temp <= 10) return 'its cold out there !';
  return 'all calm';
}

// ---------- coordinates & time ----------

export const roundCoord = (n: number) => Math.round(n * 10000) / 10000;

const pad = (n: number) => String(n).padStart(2, '0');

/** Current hour at the location, formatted like Open-Meteo's times: "2026-11-26T14:00". */
export function localNowHourIso(utcOffsetSeconds: number) {
  const d = new Date(Date.now() + utcOffsetSeconds * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function weekdayShort(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()];
}

export const dayOfMonth = (dateStr: string) => Number(dateStr.split('-')[2]);
export const hourOf = (timeIso: string) => Number(timeIso.slice(11, 13));
export const rounded = (n: number | null | undefined) => (n == null ? '--' : String(Math.round(n)));