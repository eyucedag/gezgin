import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun } from 'lucide-react-native';
import { symbolBase } from './weather';

type IconName = 'thunder' | 'snow' | 'rain' | 'drizzle' | 'fog' | 'cloud' | 'partly' | 'moon' | 'sun';

/** Icon family for a MET symbol code (day / night variants of clear sky differ). */
export function weatherIconName(code: string | null): IconName {
  const base = symbolBase(code) ?? '';
  if (base.includes('thunder')) return 'thunder';
  if (base.includes('snow') || base.includes('sleet')) return 'snow';
  if (base.includes('heavyrain') || base === 'rain' || base.includes('rainshowers')) return 'rain';
  if (base.includes('rain')) return 'drizzle';
  if (base === 'fog') return 'fog';
  if (base === 'partlycloudy' || base === 'fair') return 'partly';
  if (base === 'clearsky') return code?.endsWith('_night') ? 'moon' : 'sun';
  return 'cloud';
}

export function WeatherIcon({ code, size = 28, color }: { code: string | null; size?: number; color: string }) {
  const p = { size, color };
  switch (weatherIconName(code)) {
    case 'thunder':
      return <CloudLightning {...p} />;
    case 'snow':
      return <CloudSnow {...p} />;
    case 'rain':
      return <CloudRain {...p} />;
    case 'drizzle':
      return <CloudDrizzle {...p} />;
    case 'fog':
      return <CloudFog {...p} />;
    case 'partly':
      return <CloudSun {...p} />;
    case 'moon':
      return <Moon {...p} />;
    case 'sun':
      return <Sun {...p} />;
    default:
      return <Cloud {...p} />;
  }
}
