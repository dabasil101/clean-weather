// import { ScrollView, Text, View } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { router } from 'expo-router';
// import { CalChip, Footer, Handle, Header } from '@/components/Parts';
// import { useAllLocations } from '@/hook/useAllLocations';
// import { useLocationWeather } from '@/hook/useLocationWeather';
// import { BG, INK, MONO } from '@/lib/theme';
// import { dayOfMonth, rounded, weatherDescription, weekdayShort } from '@/lib/weather';

// export default function WeekScreen() {
//   const { selectedId } = useAllLocations();
//   const { data } = useLocationWeather(selectedId);
//   const { daily, location } = data;

//   return (
//     <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
//       <Header back />

//       <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
//         <Text style={{ fontFamily: MONO, fontSize: 40, fontWeight: '300', textAlign: 'center', marginTop: 12, color: INK }}>
//           {location?.name ?? ''}
//         </Text>

//         <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 28 }}>
//           <CalChip day={daily[0] ? dayOfMonth(daily[0].date) : '--'} />
//           <View style={{ width: 90, height: 1.5, backgroundColor: INK, marginHorizontal: 10 }} />
//           <CalChip day={daily.length ? dayOfMonth(daily[daily.length - 1].date) : '--'} />
//         </View>

//         {daily.map((day) => (
//           <View
//             key={day.date}
//             style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }}
//           >
//             <Text style={{ width: 56, fontFamily: MONO, fontSize: 17, color: INK }}>{weekdayShort(day.date)}</Text>
//             <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 17, color: INK }}>
//               {weatherDescription(day.weather_code)}
//             </Text>
//             <Text style={{ width: 70, textAlign: 'right', fontFamily: MONO, fontSize: 17, color: INK }}>
//               {rounded(day.temp_min)}/{rounded(day.temp_max)}
//             </Text>
//           </View>
//         ))}
//       </ScrollView>

//       <Handle onPress={() => router.back()} />
//       <Footer />
//     </SafeAreaView>
//   );
// }






// // import { useEffect, useState } from 'react';
// // import { ScrollView, Text, View, type TextStyle } from 'react-native';
// // import { SafeAreaView } from 'react-native-safe-area-context';
// // import { router } from 'expo-router';
// // import Animated, {
// //   Easing,
// //   FadeInDown,
// //   FadeInUp,
// //   runOnJS,
// //   useAnimatedStyle,
// //   useDerivedValue,
// //   useSharedValue,
// //   withDelay,
// //   withTiming,
// //   ZoomIn,
// // } from 'react-native-reanimated';

// // import { CalChip, Footer, Handle, Header } from '@/components/Parts';
// // import { useAllLocations } from '@/hook/useAllLocations';
// // import { useLocationWeather } from '@/hook/useLocationWeather';
// // import { BG, INK, MONO } from '@/lib/theme';
// // import { dayOfMonth, rounded, weatherDescription, weekdayShort } from '@/lib/weather';

// // /* ---------- little animated pieces ---------- */

// // function AnimatedNumber({ value, delay = 0, style }: { value: number; delay?: number; style?: TextStyle }) {
// //   const sv = useSharedValue(0);
// //   const [display, setDisplay] = useState(0);

// //   useEffect(() => {
// //     sv.value = withDelay(delay, withTiming(value, { duration: 700, easing: Easing.out(Easing.cubic) }));
// //   }, [value, delay]);

// //   useDerivedValue(() => {
// //     runOnJS(setDisplay)(Math.round(sv.value)); // React bails out when the int doesn't change
// //   });

// //   return <Animated.Text style={style}>{display}</Animated.Text>;
// // }

// // function DrawingLine({ delay }: { delay: number }) {
// //   const p = useSharedValue(0);

// //   useEffect(() => {
// //     p.value = withDelay(delay, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
// //   }, [delay]);

// //   const style = useAnimatedStyle(() => ({ width: 90 * p.value }));
// //   return <Animated.View style={[{ height: 1.5, backgroundColor: INK, marginHorizontal: 10 }, style]} />;
// // }

// // /* ---------- screen ---------- */

// // export default function WeekScreen() {
// //   const { selectedId } = useAllLocations();
// //   const { data } = useLocationWeather(selectedId);
// //   const { daily, location } = data;

// //   return (
// //     <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
// //       <Header back />

// //       <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
// //         <Animated.Text
// //           entering={FadeInDown.duration(500)}
// //           style={{ fontFamily: MONO, fontSize: 40, fontWeight: '300', textAlign: 'center', marginTop: 12, color: INK }}
// //         >
// //           {location?.name ?? ''}
// //         </Animated.Text>

// //         <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 28 }}>
// //           <Animated.View entering={ZoomIn.delay(250).springify().damping(14)}>
// //             <CalChip day={daily[0] ? dayOfMonth(daily[0].date) : '--'} />
// //           </Animated.View>

// //           <DrawingLine delay={380} />

// //           <Animated.View entering={ZoomIn.delay(450).springify().damping(14)}>
// //             <CalChip day={daily.length ? dayOfMonth(daily[daily.length - 1].date) : '--'} />
// //           </Animated.View>
// //         </View>

// //         {daily.map((day, i) => {
// //           const rowDelay = 550 + i * 90; // stagger the week like it's being typed out

// //           return (
// //             <Animated.View
// //               key={day.date}
// //               entering={FadeInUp.delay(rowDelay).duration(450)}
// //               style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }}
// //             >
// //               <Text style={{ width: 56, fontFamily: MONO, fontSize: 17, color: INK }}>{weekdayShort(day.date)}</Text>

// //               <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 17, color: INK }}>
// //                 {weatherDescription(day.weather_code)}
// //               </Text>

// //               <View style={{ width: 70, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'baseline' }}>
// //                 <AnimatedNumber
// //                   value={rounded(day.temp_min)}
// //                   delay={rowDelay + 120}
// //                   style={{ fontFamily: MONO, fontSize: 17, color: INK }}
// //                 />
// //                 <Text style={{ fontFamily: MONO, fontSize: 17, color: INK, marginHorizontal: 2 }}>/</Text>
// //                 <AnimatedNumber
// //                   value={rounded(day.temp_max)}
// //                   delay={rowDelay + 120}
// //                   style={{ fontFamily: MONO, fontSize: 17, color: INK }}
// //                 />
// //               </View>
// //             </Animated.View>
// //           );
// //         })}
// //       </ScrollView>

// //       <Handle onPress={() => router.back()} />
// //       <Footer />
// //     </SafeAreaView>
// //   );
// // }
// 

import { useEffect, useState } from 'react';
import { ScrollView, Text, View, type TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { CalChip, Footer, Handle, Header } from '@/components/Parts';
import { useAllLocations } from '@/hook/useAllLocations';
import { useLocationWeather } from '@/hook/useLocationWeather';
import { BG, INK, MONO } from '@/lib/theme';
import { dayOfMonth, rounded, weatherDescription, weekdayShort } from '@/lib/weather';

/* ---------- little animated pieces ---------- */

function AnimatedNumber({ value, delay = 0, style }: { value: number; delay?: number; style?: TextStyle }) {
  const sv = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    sv.value = withDelay(delay, withTiming(value, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [value, delay]);

  useDerivedValue(() => {
    runOnJS(setDisplay)(Math.round(sv.value)); // React bails out when the int doesn't change
  });

  return <Animated.Text style={style}>{display}</Animated.Text>;
}

function DrawingLine({ delay }: { delay: number }) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, [delay]);

  const style = useAnimatedStyle(() => ({ width: 90 * p.value }));
  return <Animated.View style={[{ height: 1.5, backgroundColor: INK, marginHorizontal: 10 }, style]} />;
}

/* ---------- screen ---------- */

export default function WeekScreen() {
  const { selectedId } = useAllLocations();
  const { data } = useLocationWeather(selectedId);
  const { daily, location } = data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG, paddingHorizontal: 20 }}>
      <Header back />

      <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
        <Animated.Text
          entering={FadeInDown.duration(500)}
          style={{ fontFamily: MONO, fontSize: 40, fontWeight: '300', textAlign: 'center', marginTop: 12, color: INK }}
        >
          {location?.name ?? ''}
        </Animated.Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 28 }}>
          <Animated.View entering={ZoomIn.delay(250).springify().damping(14)}>
            <CalChip day={daily[0] ? dayOfMonth(daily[0].date) : '--'} />
          </Animated.View>

          <DrawingLine delay={380} />

          <Animated.View entering={ZoomIn.delay(450).springify().damping(14)}>
            <CalChip day={daily.length ? dayOfMonth(daily[daily.length - 1].date) : '--'} />
          </Animated.View>
        </View>

        {daily.map((day, i) => {
          const rowDelay = 550 + i * 90; // stagger the week like it's being typed out

          return (
            <Animated.View
              key={day.date}
              entering={FadeInUp.delay(rowDelay).duration(450)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }}
            >
              <Text style={{ width: 56, fontFamily: MONO, fontSize: 17, color: INK }}>{weekdayShort(day.date)}</Text>

              <Text style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 17, color: INK }}>
                {weatherDescription(day.weather_code)}
              </Text>

              <View style={{ width: 70, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'baseline' }}>
                <AnimatedNumber
                  value={rounded(day.temp_min)}
                  delay={rowDelay + 120}
                  style={{ fontFamily: MONO, fontSize: 17, color: INK }}
                />
                <Text style={{ fontFamily: MONO, fontSize: 17, color: INK, marginHorizontal: 2 }}>/</Text>
                <AnimatedNumber
                  value={rounded(day.temp_max)}
                  delay={rowDelay + 120}
                  style={{ fontFamily: MONO, fontSize: 17, color: INK }}
                />
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>

      <Handle onPress={() => router.back()} />
      <Footer />
    </SafeAreaView>
  );
}