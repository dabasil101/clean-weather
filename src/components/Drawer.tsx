import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Bounce, FadeIn } from '@/components/Anim';
import { CalChip, Handle, Pin } from '@/components/Parts';
import { MONO, useTheme } from '@/lib/theme';
import { dayOfMonth, rounded, weatherDescription, weekdayShort } from '@/lib/weather';
import type { Daily } from '@/lib/sqlite/db';

type Props = { expanded: boolean; onToggle: () => void; daily: Daily[]; name: string };

/**
 * Collapsed: tapping anywhere on the card expands it.
 * Expanded: date range -> week page, location -> locations page, handle -> collapse.
 */
export function Drawer({ expanded, onToggle, daily, name }: Props) {
  const { c } = useTheme();
  const first = daily[0];
  const last = daily[daily.length - 1];
  const onDates = () => (expanded ? router.push('/week') : onToggle());
  const onPlace = () => (expanded ? router.push('/locations') : onToggle());

  return (
    <View>
      <Handle onPress={onToggle} active={expanded} />

      <View style={{ borderWidth: 2, borderColor: c.ink, borderRadius: 14, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Bounce onPress={onDates} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <CalChip day={first ? dayOfMonth(first.date) : '--'} />
            <View style={{ width: 34, height: 1.5, backgroundColor: c.ink, marginHorizontal: 6 }} />
            <CalChip day={last ? dayOfMonth(last.date) : '--'} />
          </Bounce>

          <Bounce
            onPress={onPlace}
            outerStyle={{ flexShrink: 1, marginLeft: 12 }}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Pin />
            <Text numberOfLines={1} style={{ fontFamily: MONO, fontSize: 20, color: c.ink, flexShrink: 1 }}>
              {name.toLowerCase()}
            </Text>
          </Bounce>
        </View>

        {/* rows mount when the drawer opens, so they cascade in each time */}
        {expanded &&
          daily.slice(0, 4).map((day, i) => (
            <FadeIn
              key={day.date}
              delay={120 + i * 80}
              distance={14}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 }}
            >
              <Text style={{ width: 52, fontFamily: MONO, fontSize: 16, color: c.ink }}>{weekdayShort(day.date)}</Text>
              <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 16, color: c.ink }}>
                {weatherDescription(day.weather_code)}
              </Text>
              <Text style={{ width: 64, textAlign: 'right', fontFamily: MONO, fontSize: 16, color: c.ink }}>
                {rounded(day.temp_min)}/{rounded(day.temp_max)}
              </Text>
            </FadeIn>
          ))}
      </View>
    </View>
  );
}