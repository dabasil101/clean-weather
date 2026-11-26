import { Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { CalChip, Handle, Pin } from '@/components/Parts';
import { INK, MONO } from '@/lib/theme';
import { dayOfMonth, rounded, weatherDescription, weekdayShort } from '@/lib/weather';
import type { Daily } from '@/lib/sqlite/db';

type Props = { expanded: boolean; onToggle: () => void; daily: Daily[]; name: string };

/**
 * Collapsed: tapping anywhere on the card expands it.
 * Expanded: date range -> week page, location -> locations page, handle -> collapse.
 */
export function Drawer({ expanded, onToggle, daily, name }: Props) {
  const first = daily[0];
  const last = daily[daily.length - 1];
  const onDates = () => (expanded ? router.push('/week/week') : onToggle());
  const onPlace = () => (expanded ? router.push('/location/Locations') : onToggle());

  return (
    <View>
      <Handle onPress={onToggle} />

      <View style={{ borderWidth: 2, borderColor: INK, borderRadius: 14, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={onDates} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <CalChip day={first ? dayOfMonth(first.date) : '--'} />
            <View style={{ width: 34, height: 1.5, backgroundColor: INK, marginHorizontal: 6 }} />
            <CalChip day={last ? dayOfMonth(last.date) : '--'} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onPlace}
            style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1, marginLeft: 12 }}
          >
            <Pin />
            <Text numberOfLines={1} style={{ fontFamily: MONO, fontSize: 20, color: INK, flexShrink: 1 }}>
              {name.toLowerCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {expanded &&
          daily.slice(0, 4).map((day) => (
            <View
              key={day.date}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 }}
            >
              <Text style={{ width: 52, fontFamily: MONO, fontSize: 16, color: INK }}>{weekdayShort(day.date)}</Text>
              <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 16, color: INK }}>
                {weatherDescription(day.weather_code)}
              </Text>
              <Text style={{ width: 64, textAlign: 'right', fontFamily: MONO, fontSize: 16, color: INK }}>
                {rounded(day.temp_min)}/{rounded(day.temp_max)}
              </Text>
            </View>
          ))}
      </View>
    </View>
  );
}