# SQLite in React Native: a hands-on guide with Expo

> **Clean Weather** is a small, minimalist weather app. The app is just the gateway: the point of this repo is to show **how to design, create, write to, read from, and debug a SQLite database in a React Native (Expo) app**, using real code that runs on a real phone.

<p align="center">
  <img src="assets/images/home-dark-clear.jpg" width="220" alt="Home screen, dark theme, clear weather" />
  <img src="assets/images/home-light-rain.jpg" width="220" alt="Home screen, light theme, rain" />
  <img src="assets/images/locations.jpg" width="220" alt="Locations screen with three saved places" />
</p>

---

## Table of contents

1. [What you will learn](#1-what-you-will-learn)
2. [Why SQLite on a phone?](#2-why-sqlite-on-a-phone)
3. [The app in 60 seconds](#3-the-app-in-60-seconds)
4. [Setup](#4-setup)
5. [Project structure](#5-project-structure)
6. [Step 1: Open a database](#6-step-1-open-a-database)
7. [Step 2: Design the schema](#7-step-2-design-the-schema)
8. [Step 3: Initialise it safely](#8-step-3-initialise-it-safely)
9. [Step 4: The expo-sqlite API cheat sheet](#9-step-4-the-expo-sqlite-api-cheat-sheet)
10. [Step 5: Write data (upserts and transactions)](#10-step-5-write-data-upserts-and-transactions)
11. [Step 6: Read data (typed queries and hooks)](#11-step-6-read-data-typed-queries-and-hooks)
12. [Step 7: Cache freshness](#12-step-7-cache-freshness)
13. [Step 8: A key-value settings table](#13-step-8-a-key-value-settings-table)
14. [Migrations](#14-migrations)
15. [Debugging and inspecting the database](#15-debugging-and-inspecting-the-database)
16. [Bugs we hit (and what they teach)](#16-bugs-we-hit-and-what-they-teach)
17. [Pitfalls checklist](#17-pitfalls-checklist)
18. [Going further](#18-going-further)
19. [Code tour](#19-code-tour)
20. [Credits](#20-credits)

---

## 1. What you will learn

- Opening a SQLite database in Expo with `expo-sqlite`
- Designing a relational schema: primary keys, composite keys, `UNIQUE`, foreign keys, `ON DELETE CASCADE`
- Creating tables idempotently and seeding lookup data
- Safe, parameterised queries (no string concatenation)
- Upserts with `ON CONFLICT ... DO UPDATE`
- Transactions with `withTransactionSync`
- Typed reads with TypeScript generics, and re-reading on screen focus
- Using SQLite as an **offline cache** for a remote API
- Persisting app settings (theme, selected location) in a key-value table
- Inspecting the `.db` file on a device and avoiding the classic traps

## 2. Why SQLite on a phone?

SQLite is a full relational database that lives in **one file inside your app's private storage**. There is no server and no network, and it works offline. The same engine runs on iOS and Android.

| Need | Good fit |
| --- | --- |
| A few flags or tokens (`onboarded = true`) | AsyncStorage / MMKV / SecureStore |
| Lists of records you filter, sort, join, or update | **SQLite** |
| Data that must survive offline and sync later | **SQLite** |
| Relationships (one location has many hourly rows) | **SQLite** |
| Thousands of rows read quickly | **SQLite** (indexes) |

In this app the weather API is the *source of truth*, and SQLite is a **local cache plus store**. The UI only ever reads from SQLite, so the app opens instantly and still shows data with no signal.

## 3. The app in 60 seconds

- **Home:** the current temperature, an hourly bar and a bottom drawer with the next days.
- **Locations:** search places, keep up to **3** in the database, delete or switch.
- **Week:** a 7-day forecast.
- **Theme:** light/dark toggle (saved in SQLite too).

<p align="center">
  <img src="assets/images/home-dark-rain.jpg" width="200" alt="Home, dark, rain with falling streaks" />
  <img src="assets/images/home-light-partly-cloudy.jpg" width="200" alt="Home, light, partly cloudy, -4 degrees" />
  <img src="assets/images/week.jpg" width="200" alt="Seven day forecast" />
</p>

### Data flow

```mermaid
flowchart LR
    API[(Open-Meteo API)] -->|fetch JSON| SYNC[server.ts<br/>syncWeatherData]
    SYNC -->|one transaction| DB[(SQLite<br/>clean_weather_v2.db)]
    DB -->|getAllSync / getFirstSync| HOOKS[hooks<br/>useAllLocations<br/>useLocationWeather]
    HOOKS --> UI[Screens<br/>Home / Locations / Week]
    UI -->|add, remove, select| DB
```

The rule that keeps the code simple: **the network writes to the database, and the screens read from the database.** Screens never render the raw API response.

## 4. Setup

```bash
# 1. create the project
npx create-expo-app@latest clean-weather
cd clean-weather

# 2. the database (and the other libraries the app uses)
npx expo install expo-sqlite expo-location react-native-svg
npm install lucide-react-native

# 3. run
npx expo start
```

Open it with Expo Go or a development build. `expo-sqlite` works in both. This guide uses the modern `expo-sqlite` API (Expo SDK 52 or newer).

## 5. Project structure

```
src/
├─ app/                     # expo-router screens
│  ├─ _layout.tsx           # providers + navigation stack
│  ├─ index.tsx             # Home
│  ├─ locations.tsx         # search + saved locations (max 3)
│  └─ week.tsx              # 7-day forecast
├─ components/              # UI pieces (Drawer, HourlyBar, WeatherIcon, ...)
├─ hook/                    # data hooks: they talk to SQLite
│  ├─ useAllLocations.ts
│  ├─ useLocationWeather.ts
│  └─ useWeatherSync.ts
└─ lib/
   ├─ sqlite/db.ts          # ★ open DB, schema, types, settings helpers
   ├─ server/server.ts      # ★ API -> SQLite sync (transaction)
   ├─ weather.ts            # pure helpers (codes, time helpers)
   └─ theme.tsx             # light/dark, persisted via the setting table
```

The two starred files are the heart of this guide.

## 6. Step 1: Open a database

```ts
import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('clean_weather_v2.db');
```

- `openDatabaseSync(name)` opens the file, or **creates it if it does not exist**.
- Export **one** `db` and import it everywhere. One connection means one place to configure it.
- The file lives in the app's private sandbox (`SQLite.defaultDatabaseDirectory`). Other apps cannot read it, and it is deleted when the app is uninstalled.

**Sync or async?** `expo-sqlite` offers both.

| | Sync (`...Sync`) | Async (`...Async`) |
| --- | --- | --- |
| Blocks the JS thread | Yes, briefly | No |
| Code | Simple, no `await` | `await` everywhere |
| Best for | Small, fast queries (like this app) | Big imports, heavy queries |

This app uses the sync API because every query touches a few hundred rows at most, which takes well under a few milliseconds. For large data sets, switch to the async API.

## 7. Step 2: Design the schema

```mermaid
erDiagram
    location ||--o{ hourly : "has 168 rows"
    location ||--o{ day : "has 7 rows"
    weather_code ||--o{ hourly : describes
    weather_code ||--o{ day : describes
    location {
        INTEGER id PK
        TEXT name
        REAL latitude
        REAL longitude
        TEXT timezone
        INTEGER utc_offset
        INTEGER last_synced
    }
    hourly {
        INTEGER location_id PK,FK
        TEXT time PK
        REAL temp
        INTEGER weather_code FK
    }
    day {
        INTEGER location_id PK,FK
        TEXT date PK
        REAL temp_max
        REAL temp_min
        INTEGER weather_code FK
    }
    weather_code {
        INTEGER code PK
        TEXT description
    }
    setting {
        TEXT key PK
        TEXT value
    }
```

The key decisions, and why:

| Decision | Why |
| --- | --- |
| `UNIQUE (latitude, longitude)` on `location` | The same place cannot be saved twice. It also makes upserts possible. |
| **Composite primary key** `(location_id, time)` on `hourly` | A location has exactly one row per hour. Re-inserting the same hour replaces it instead of duplicating. |
| `REFERENCES location(id) ON DELETE CASCADE` | Delete one location and all its hourly and daily rows disappear automatically. |
| `weather_code` **lookup table** | Store the small integer `63` in thousands of rows, and keep the text `"rain"` in one place. |
| `setting(key, value)` table | A tiny key-value store for the theme and selected location, with no extra library. |
| Time stored as `TEXT` in ISO format (`2026-11-27T14:00`) | ISO strings sort and compare correctly as text. See [Step 6](#11-step-6-read-data-typed-queries-and-hooks). |
| `last_synced INTEGER` (epoch ms) | Needed for the cache-freshness check. See [Step 7](#12-step-7-cache-freshness). |
| Measurement columns are nullable | The API can return `null` for a value. Do not crash on it. |

> SQLite is *dynamically typed*. `INTEGER`, `REAL` and `TEXT` are "affinities", not strict rules. Typed TypeScript models (below) are what keep you honest.

The full schema is in [`src/lib/sqlite/db.ts`](src/lib/sqlite/db.ts). Here is the core:

```sql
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

CREATE TABLE IF NOT EXISTS hourly (
  location_id  INTEGER NOT NULL REFERENCES location(id) ON DELETE CASCADE,
  time         TEXT NOT NULL,
  temp         REAL,
  weather_code INTEGER REFERENCES weather_code(code),
  -- ...wind, humidity, pressure, etc.
  PRIMARY KEY (location_id, time)
);
```

> ⚠️ **`PRAGMA foreign_keys = ON` is off by default in SQLite and is per-connection.** Without it, `ON DELETE CASCADE` silently does nothing.

### TypeScript models

Mirror every table with a type so queries are typed end to end:

```ts
export type Location = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset: number;        
  last_synced: number | null; 
};

export type Hourly = {
  location_id: number;
  time: string;
  temp: number | null;
  weather_code: number | null;
};
```

A nullable column in SQL (`REAL`) becomes `number | null` in TypeScript.

## 8. Step 3: Initialise it safely

```ts
export const initializeDatabase = () => {
  try {
    db.execSync(schema); 

    for (const [code, description] of Object.entries(WMO_CODES)) {
      db.runSync(
        'INSERT OR IGNORE INTO weather_code (code, description) VALUES (?, ?)',
        [Number(code), description]
      );
    }
  } catch (error) {
    console.log('error initialize database', error);
  }
};

initializeDatabase();
```

Three habits to copy:

1. **Idempotent:** `CREATE TABLE IF NOT EXISTS` and `INSERT OR IGNORE` mean running it twice is harmless.
2. **`execSync` for DDL:** it runs several statements at once (schema, pragmas). It does not return rows.
3. **Initialise at import time, not in a `useEffect`.** See [the init-order bug](#bug-5-tables-did-not-exist-yet).

## 9. Step 4: The expo-sqlite API cheat sheet

| You want to... | Sync call | Returns |
| --- | --- | --- |
| Run schema / several statements | `db.execSync(sql)` | nothing |
| INSERT / UPDATE / DELETE | `db.runSync(sql, params)` | `{ lastInsertRowId, changes }` |
| Get **one** row (or `null`) | `db.getFirstSync<T>(sql, params)` | `T \| null` |
| Get **all** rows | `db.getAllSync<T>(sql, params)` | `T[]` |
| Stream rows one by one | `for (const row of db.getEachSync<T>(sql, params))` | iterator |
| Many writes, atomically | `db.withTransactionSync(() => { ... })` | nothing |
| Reusable prepared statement | `db.prepareSync(sql)` then `stmt.executeSync(params)` and `stmt.finalizeSync()` | statement |

The async equivalents are `openDatabaseAsync`, `execAsync`, `runAsync`, `getFirstAsync`, `getAllAsync` and `withTransactionAsync`.

### Always bind parameters

```ts
db.getFirstSync('SELECT id FROM location WHERE latitude = ? AND longitude = ?', [lat, lon]);

db.runSync('INSERT INTO setting (key, value) VALUES ($key, $value)', { $key: 'theme', $value: 'dark' });

db.getAllSync(`SELECT * FROM location WHERE name = '${userInput}'`);
```

## 10. Step 5: Write data (upserts and transactions)

This is the sync function that turns an API response into rows ([`src/lib/server/server.ts`](src/lib/server/server.ts)):

```ts
export async function syncWeatherData(latitude: number, longitude: number, locationName: string) {
  const lat = roundCoord(latitude);   
  const lon = roundCoord(longitude);

  const response = await fetch(buildApiUrl(lat, lon));
  if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
  const data = await response.json();

  let locationId = 0;

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO location (name, latitude, longitude, timezone, utc_offset, last_synced)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(latitude, longitude) DO UPDATE SET
         timezone    = excluded.timezone,
         utc_offset  = excluded.utc_offset,
         last_synced = excluded.last_synced`,
      [locationName, lat, lon, data.timezone, data.utc_offset_seconds ?? 0, Date.now()]
    );

    const row = db.getFirstSync<{ id: number }>(
      'SELECT id FROM location WHERE latitude = ? AND longitude = ?', [lat, lon]
    );
    locationId = row!.id;

    db.runSync('DELETE FROM hourly WHERE location_id = ?', [locationId]);
    db.runSync('DELETE FROM day    WHERE location_id = ?', [locationId]);

    for (let i = 0; i < data.hourly.time.length; i++) {
      db.runSync(
        `INSERT INTO hourly (location_id, time, temp, /* ... */ weather_code)
         VALUES (?, ?, ?, /* ... */ ?)`,
        [locationId, data.hourly.time[i], data.hourly.temperature_2m[i], /* ... */ data.hourly.weather_code[i]]
      );
    }
  });

  return locationId;
}
```

### Why a transaction?

- **Atomic:** if row 100 of 168 throws, *everything* rolls back. You never end up with half a forecast.
- **Fast:** without a transaction, SQLite commits to disk after every single insert. Wrapping ~175 inserts in one transaction is dramatically faster.
- `withTransactionSync` commits when the callback returns and **rolls back if it throws**, so no manual `BEGIN` / `COMMIT` / `ROLLBACK`.

### Why upsert?

`INSERT ... ON CONFLICT(...) DO UPDATE` means "insert, or update if it already exists". It works because of the `UNIQUE (latitude, longitude)` constraint. `excluded.<col>` refers to the value you tried to insert.

> `INSERT OR IGNORE` and `INSERT OR REPLACE` exist too, but they only do something useful when a **UNIQUE / PRIMARY KEY** constraint can actually conflict. See [Bug 3](#bug-3-insert-or-ignore-with-no-unique-constraint).

### Deleting

```ts
db.runSync('DELETE FROM location WHERE id = ?', [id]);
```

One statement, and the database keeps itself consistent.

## 11. Step 6: Read data (typed queries and hooks)

A hook is a thin wrapper that runs a query and puts the result in state ([`src/hook/useLocationWeather.ts`](src/hook/useLocationWeather.ts)):

```ts
export function useLocationWeather(locationId: number | null) {
  const [data, setData] = useState<LocationWeatherData>(EMPTY);

  const refetch = useCallback(() => {
    if (locationId == null) return setData(EMPTY);

    const location = db.getFirstSync<Location>('SELECT * FROM location WHERE id = ?', [locationId]);
    if (!location) return setData(EMPTY);

    const hourly = db.getAllSync<Hourly>(
      'SELECT * FROM hourly WHERE location_id = ? AND time >= ? ORDER BY time ASC LIMIT 24',
      [locationId, localNowHourIso(location.utc_offset)]   // "from now on"
    );

    const daily = db.getAllSync<Daily>(
      'SELECT * FROM day WHERE location_id = ? ORDER BY date ASC LIMIT 7',
      [locationId]
    );

    setData({ location, hourly, daily, current: { temp: hourly[0]?.temp ?? null /* ... */ } });
  }, [locationId]);

  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  return { data, refetch };
}
```

Things to notice:

- **Generics** (`getAllSync<Hourly>`) give you typed rows. `expo-sqlite` does not validate them at runtime, so keep the types in sync with the schema.
- **`useFocusEffect`** re-queries whenever the screen is focused. That is how Home updates after you add a location on another screen. A plain `useEffect(..., [])` would run only once and show stale data.
- **"Current weather" is just a query:** the first hourly row at or after *now*.
- Queries run on every focus, so `ORDER BY` and `LIMIT` do the heavy lifting in SQL rather than in JavaScript.

### Joins: the home list

`useAllLocations` reads each location plus its current hour (see [`src/hook/useAllLocations.ts`](src/hook/useAllLocations.ts)):

```ts
const rows = db.getAllSync<Location>('SELECT * FROM location ORDER BY id ASC');

const withCurrent = rows.map((l) => {
  const hours = db.getAllSync<{ temp: number | null; weather_code: number | null }>(
    'SELECT temp, weather_code FROM hourly WHERE location_id = ? AND time >= ? ORDER BY time ASC LIMIT 4',
    [l.id, localNowHourIso(l.utc_offset)]
  );
  return { ...l, current_temp: hours[0]?.temp ?? null /* ... */ };
});
```

With three locations at most, a query per location is perfectly fine and very readable. With many rows you would write a single `JOIN`.

### Comparing times correctly

Open-Meteo returns times like `2026-11-27T14:00`, **in the location's own timezone**. To ask "what is the current hour *there*?", the app stores `utc_offset` and computes:

```ts
export function localNowHourIso(utcOffsetSeconds: number) {
  const d = new Date(Date.now() + utcOffsetSeconds * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}
```

Because every string has the same fixed-width format, `time >= '2026-11-27T14:00'` works as a **text comparison**.

## 12. Step 7: Cache freshness

Do not hit the network on every screen focus. Keep a timestamp and skip fetches that are too soon ([`src/hook/useWeatherSync.ts`](src/hook/useWeatherSync.ts)):

```ts
const FRESHNESS_MS = 5 * 60 * 1000;

const existing = db.getFirstSync<{ id: number; last_synced: number | null }>(
  'SELECT id, last_synced FROM location WHERE latitude = ? AND longitude = ?',
  [roundCoord(latitude), roundCoord(longitude)]
);

if (!force && existing?.last_synced && Date.now() - existing.last_synced < FRESHNESS_MS) {
  return existing.id;           
}
return await syncWeatherData(latitude, longitude, locationName);
```

`syncLocation` returns the **location id on success, or `null` on failure**, so callers can show an error instead of pretending it worked.

Pull-to-refresh on Home calls it with `force = true`.

## 13. Step 8: A key-value settings table

You do not need another storage library for a handful of preferences:

```ts
export const getSetting = (key: string): string | null =>
  db.getFirstSync<{ value: string }>('SELECT value FROM setting WHERE key = ?', [key])?.value ?? null;

export const setSetting = (key: string, value: string) =>
  db.runSync(
    'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
```

Used for:

```ts
setSetting('theme', 'dark');                       
setSetting('selected_location_id', String(id));    
```

It is the same upsert pattern again, and the preferences live next to the data they relate to.

## 14. Migrations

The schema will change. `CREATE TABLE IF NOT EXISTS` does **not** alter an existing table, so adding a column later needs a migration. SQLite has a built-in version number you can use, `PRAGMA user_version`:

```ts
const LATEST = 2;

export function migrate() {
  const { user_version } = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!;
  if (user_version >= LATEST) return;

  db.withTransactionSync(() => {
    if (user_version < 1) {
      db.execSync(schemaV1);
    }
    if (user_version < 2) {
      db.execSync('ALTER TABLE location ADD COLUMN last_synced INTEGER');
    }
    db.execSync(`PRAGMA user_version = ${LATEST}`);
  });
}
```

Each step runs once, in order, inside a transaction.

> **In this project** the schema changed a lot early on, so the file name was bumped (`clean_weather.db` to `clean_weather_v2.db`) to start fresh. That is fine for a demo with disposable data. A real app with user data needs a migration like the one above.

## 15. Debugging and inspecting the database

**Log it.** The quickest check is a `console.log` of `db.getAllSync('SELECT * FROM location')`.

**Pull the file off a device** (debug / development builds):

```bash
adb exec-out run-as <your.package.name> cat files/SQLite/clean_weather_v2.db > clean_weather_v2.db
```

Then open it in [DB Browser for SQLite](https://sqlitebrowser.org/) or run:

```bash
sqlite3 clean_weather_v2.db "SELECT name, last_synced FROM location;"
```

> SQLite may keep recent writes in a `-wal` file next to the database. If a row you expect is missing, copy the `-wal` and `-shm` files too.

**Reset during development.** Uninstall the app, or call `SQLite.deleteDatabaseSync('clean_weather_v2.db')` before opening it.

**Handy queries**

```sql
SELECT COUNT(*) FROM hourly;                       
SELECT name, datetime(last_synced/1000,'unixepoch') FROM location;
PRAGMA foreign_key_check;                          
PRAGMA table_info(location);                       
```

## 16. Bugs we hit (and what they teach)

These all happened while building this app. They are the best part of the lesson.

### Bug 1: `TypeError: undefined is not a function` on `insertCode.run(...)`

```ts
const insertCode = db.prepareSync('INSERT OR IGNORE INTO weather_code (code, description) VALUES (?, ?)');
allCodes.forEach(code => insertCode.run(code, `Code ${code}`));
```

**Fix:** use `db.runSync(sql, params)`, or `stmt.executeSync(params)` followed by `stmt.finalizeSync()`. For a few hundred rows inside a transaction, `runSync` is plenty fast and has no statement lifecycle to manage.

> Lesson: the API you remember from another SQLite library (`.run`) may not be the API of the one you installed. Read the method names in the docs, and read the first line of the error: it points straight at the bad call.

### Bug 2: "freshness" check that never re-fetched

```ts
SELECT MAX(time) FROM hourly WHERE location_id = ...
```

`now - future` is negative, which is always `< 5 minutes`, so the app thought its data was always fresh and never synced again.

**Fix:** store *when we synced* (`last_synced`), not *what the data covers*.

### Bug 3: `INSERT OR IGNORE` with no UNIQUE constraint

```sql
INSERT OR IGNORE INTO location (name, latitude, longitude, timezone) VALUES (?, ?, ?, ?)
```

**Fix:** add `UNIQUE (latitude, longitude)` and use a real upsert (`ON CONFLICT ... DO UPDATE`). `OR IGNORE` is only as good as the constraints behind it.

### Bug 4: comparing times in two different formats

```sql
-- ❌ SQLite:  '2026-11-27 10:00:00'   (UTC, with a space)
--    API:     '2026-11-27T13:00'      (local, with a "T")
WHERE time >= datetime('now')
```

Text comparison treats `'T'` as bigger than `' '`, and `datetime('now')` is in UTC while the data is in local time. The result is wrong rows around midnight and a wrong "current hour".

**Fix:** compute the current local hour in JavaScript in the **same format as the stored data** (`localNowHourIso`) and pass it as a parameter. *Compare like with like.*

### Bug 5: tables did not exist yet

```tsx
useEffect(() => { initializeDatabase(); }, []);
```

In React, **a child's effects run before its parent's effects**. The home screen queried the database before the layout had created the tables.

**Fix:** call `initializeDatabase()` at the module level of `db.ts`. The first import runs it, so any code that can touch `db` is guaranteed to find the tables.

### Bug 6: success message on a failed save

The sync hook caught errors and returned nothing, so the screen showed "added successfully!" even when the request failed.

**Fix:** return a value that can mean failure (`number | null`) and make the caller check it.

## 17. Pitfalls checklist

- [ ] `PRAGMA foreign_keys = ON;` is in the schema
- [ ] One shared `db` instance, opened once
- [ ] Every query uses `?` parameters, never string concatenation
- [ ] Tables are created with `IF NOT EXISTS`, and seeded with `INSERT OR IGNORE`
- [ ] Multi-row writes are wrapped in `withTransactionSync`
- [ ] Upserts have a real `UNIQUE` / `PRIMARY KEY` to conflict on
- [ ] Dates are stored in **one** consistent format and compared in that format
- [ ] Screens re-read on focus (`useFocusEffect`), not only on mount
- [ ] Functions that can fail return something the UI can check
- [ ] Schema changes go through a migration (`PRAGMA user_version`)
- [ ] TypeScript types match the table columns (nullable column = `| null`)
- [ ] Big loops of writes are never done outside a transaction

## 18. Going further

- **`SQLiteProvider` + `useSQLiteContext`:** the provider-based pattern from `expo-sqlite`, with an `onInit` callback for migrations. A good fit once you outgrow one global `db`.
- **Async API:** move to `openDatabaseAsync` and `withTransactionAsync` for large imports.
- **Live queries:** `expo-sqlite` can notify you of changes (change listeners), and ORMs such as [Drizzle](https://orm.drizzle.team/assets/connect-expo-sqlite) build `useLiveQuery` hooks on top. Check the docs for your SDK version.
- **Indexes:** add `CREATE INDEX` for columns you filter on often. Here the composite primary keys already index the hot queries.
- **Encryption:** SQLCipher support exists via the `expo-sqlite` config plugin.
- **Sync to a backend:** keep SQLite as the local source for the UI, and push or pull to Supabase / your API in the background.

## 19. Code tour

> Replace these with your own editor screenshots. Suggested file names are shown.

| Screenshot | File | What to highlight |
| --- | --- | --- |
| ![db.ts](assets/images/code-db-ts.png) | `src/lib/sqlite/db.ts` | the schema string and `initializeDatabase()` |
| ![server.ts](assets/images/code-server-ts.png) | `src/lib/server/server.ts` | the transaction and the upsert |
| ![hooks](assets/images/code-hooks.png) | `src/hook/useLocationWeather.ts` | typed `getAllSync<T>` and `useFocusEffect` |
| ![settings](assets/images/code-settings.png) | `src/lib/sqlite/db.ts` | `getSetting` / `setSetting` |

### The UI, one more look

<p align="center">
  <img src="assets/images/home-dark-clear.jpg" width="170" alt="Dark, clear" />
  <img src="assets/images/home-dark-rain.jpg" width="170" alt="Dark, rain" />
  <img src="assets/images/home-light-rain.jpg" width="170" alt="Light, rain" />
  <img src="assets/images/home-light-partly-cloudy.jpg" width="170" alt="Light, partly cloudy" />
  <img src="assets/images/week.jpg" width="170" alt="Week" />
  <img src="assets/images/locations.jpg" width="170" alt="Locations" />
</p>

## 20. Credits

- Weather data: [Open-Meteo](https://open-meteo.com/) (forecast and geocoding APIs)
- Icons: [Lucide](https://lucide.dev/)
- Database: SQLite via [`expo-sqlite`](https://docs.expo.dev/versions/latest/sdk/sqlite/)
