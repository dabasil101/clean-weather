import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudRainWind, CloudSnow, CloudSun,
  CloudSunRain, Minus, Snowflake, Sun,
} from 'lucide-react-native';
import { useTheme } from '@/lib/theme';

function pick(code: number | null) {
  if (code == null) return Minus;
  if (code <= 1) return Sun;
  if (code === 2) return CloudSun;
  if (code === 3) return Cloud;
  if (code <= 48) return CloudFog;
  if (code <= 57) return CloudDrizzle;
  if (code <= 67) return CloudRain;
  if (code === 77) return Snowflake;
  if (code <= 77) return CloudSnow;
  if (code <= 81) return CloudSunRain;
  if (code === 82) return CloudRainWind;
  if (code <= 86) return CloudSnow;
  return CloudLightning;
}

/** Line icon that follows the theme (white on dark, black on light) unless you pass a colour. */
export function WeatherIcon({
  code, size = 24, color, strokeWidth = 1.75,
}: {
  code: number | null;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const { c } = useTheme();
  const Icon = pick(code);
  return <Icon size={size} color={color ?? c.ink} strokeWidth={strokeWidth} />;
}