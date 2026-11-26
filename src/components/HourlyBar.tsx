import { useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View } from 'react-native';
import { FadeIn } from '@/components/Anim';
import { WeatherIcon } from '@/components/WeatherIcons';
import { MONO, useTheme } from '@/lib/theme';
import { hourOf, rounded } from '@/lib/weather';
import type { Hourly } from '@/lib/sqlite/db';

/** 5 hours visible at a time; items cascade in, and the bar above tracks the scroll. */
export function HourlyBar({ hours, animKey }: { hours: Hourly[]; animKey?: unknown }) {
  const { c } = useTheme();
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const [x, setX] = useState(0);

  const itemW = viewW / 5;
  const overflow = Math.max(contentW - viewW, 0);
  const thumbW = contentW > 0 ? Math.min(viewW, (viewW * viewW) / contentW) : viewW;
  const thumbLeft = overflow > 0 ? (Math.min(Math.max(x, 0), overflow) / overflow) * (viewW - thumbW) : 0;

  return (
    <View onLayout={(e) => setViewW(e.nativeEvent.layout.width)}>
      <View style={{ height: 8, justifyContent: 'center', marginBottom: 10 }}>
        <View style={{ height: 1.5, backgroundColor: c.ink }} />
        <View
          style={{
            position: 'absolute', left: thumbLeft, width: thumbW, height: 5,
            borderRadius: 3, backgroundColor: c.ink,
          }}
        />
      </View>

      {viewW > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setX(e.nativeEvent.contentOffset.x)}
          onContentSizeChange={(w) => setContentW(w)}
        >
          {hours.map((h, i) => (
            <FadeIn
              key={h.time}
              delay={Math.min(i, 6) * 60}
              kind="up"
              distance={16}
              retrigger={animKey}
              style={{ width: itemW, alignItems: 'center' }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 13, color: c.ink }}>{i === 0 ? 'now' : hourOf(h.time)}</Text>
              <View style={{ marginVertical: 8 }}>
                <WeatherIcon code={h.weather_code} size={26} />
              </View>
              <Text style={{ fontFamily: MONO, fontSize: 15, color: c.ink }}>{rounded(h.temp)}</Text>
            </FadeIn>
          ))}
        </ScrollView>
      )}
    </View>
  );
}