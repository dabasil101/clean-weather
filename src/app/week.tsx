import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FadeIn } from '@/components/Anim';
import { CalChip, Footer, Handle, Header } from '@/components/Parts';
import { useAllLocations } from '@/hook/useAllLocations';
import { useLocationWeather } from '@/hook/useLocationWeather';
import { BG, INK, MONO } from '@/lib/theme';
import { dayOfMonth, rounded, weatherDescription, weatherIcon, weekdayShort } from '@/lib/weather';

export default function WeekScreen() {
  const { selectedId } = useAllLocations();
  const { data } = useLocationWeather(selectedId);
  const { daily, location } = data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
      <Header back />

      <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
        <FadeIn delay={100} retrigger={location?.id}>
          <Text style={{ fontFamily: MONO, fontSize: 40, fontWeight: '300', textAlign: 'center', marginTop: 12, color: INK }}>
            {location?.name ?? ''}
          </Text>
        </FadeIn>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 28 }}>
          <FadeIn kind="pop" delay={200}>
            <CalChip day={daily[0] ? dayOfMonth(daily[0].date) : '--'} />
          </FadeIn>
          <FadeIn kind="right" distance={-40} delay={300} style={{ width: 90, marginHorizontal: 10 }}>
            <View style={{ height: 1.5, backgroundColor: INK }} />
          </FadeIn>
          <FadeIn kind="pop" delay={400}>
            <CalChip day={daily.length ? dayOfMonth(daily[daily.length - 1].date) : '--'} />
          </FadeIn>
        </View>

        {daily.map((day, i) => (
          <FadeIn
            key={day.date}
            kind="right"
            distance={40}
            delay={450 + i * 80}
            retrigger={location?.id}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }}
          >
            <Text style={{ width: 56, fontFamily: MONO, fontSize: 17, color: INK }}>{weekdayShort(day.date)}</Text>
            <Text style={{ fontSize: 20 }}>{weatherIcon(day.weather_code)}</Text>
            <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 17, color: INK }}>
              {weatherDescription(day.weather_code)}
            </Text>
            <Text style={{ width: 70, textAlign: 'right', fontFamily: MONO, fontSize: 17, color: INK }}>
              {rounded(day.temp_min)}/{rounded(day.temp_max)}
            </Text>
          </FadeIn>
        ))}
      </ScrollView>

      <Handle onPress={() => router.back()} />
      <Footer />
    </SafeAreaView>
  );
}