// Δεδομένα καιρού από το Open-Meteo (δωρεάν, χωρίς API key).

import { t, getLang, locale } from './i18n.js';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const PRESETS = [
  { name: 'Πάτρα', country: 'Ελλάδα', names: { en: 'Patras' }, countries: { en: 'Greece' }, lat: 38.2466, lon: 21.7346 },
  { name: 'Αθήνα', country: 'Ελλάδα', names: { en: 'Athens' }, countries: { en: 'Greece' }, lat: 37.9838, lon: 23.7275 },
  { name: 'Ρέικιαβικ', country: 'Ισλανδία', names: { en: 'Reykjavik' }, countries: { en: 'Iceland' }, lat: 64.1466, lon: -21.9426 },
  { name: 'Τόκιο', country: 'Ιαπωνία', names: { en: 'Tokyo' }, countries: { en: 'Japan' }, lat: 35.6762, lon: 139.6503 },
  { name: 'Κάιρο', country: 'Αίγυπτος', names: { en: 'Cairo' }, countries: { en: 'Egypt' }, lat: 30.0444, lon: 31.2357 },
  { name: 'Ρίο ντε Τζανέιρο', country: 'Βραζιλία', names: { en: 'Rio de Janeiro' }, countries: { en: 'Brazil' }, lat: -22.9068, lon: -43.1729 },
];

/** Όνομα και χώρα πόλης στη γλώσσα της διεπαφής (όπου υπάρχει μετάφραση). */
export const cityName = (c) => c?.names?.[getLang()] || c?.name || '';
export const cityCountry = (c) => c?.countries?.[getLang()] || c?.country || '';

/** Προσθέτει τις μεταφράσεις ονόματος σε πόλη που ταιριάζει με προεπιλεγμένη
 *  (π.χ. αγαπημένες που αποθηκεύτηκαν πριν υπάρξουν δύο γλώσσες). */
export function withTranslations(city) {
  const key = (c) => `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;
  const preset = PRESETS.find((p) => key(p) === key(city));
  return preset ? { ...city, names: preset.names, countries: preset.countries } : city;
}

export async function searchCities(query) {
  const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=6&language=${getLang()}&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Αναζήτηση πόλης: HTTP ${res.status}`);
  const data = await res.json();
  return (data.results || []).map((c) => ({
    name: c.name,
    country: c.country || '',
    region: c.admin1 || '',
    lat: c.latitude,
    lon: c.longitude,
  }));
}

export async function getWeather(lat, lon) {
  const fields = [
    'temperature_2m',
    'relative_humidity_2m',
    'wind_speed_10m',
    'cloud_cover',
    'precipitation',
    'is_day',
    'weather_code',
  ].join(',');
  const url = `${FORECAST_URL}?latitude=${lat}&longitude=${lon}&current=${fields}&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Καιρός: HTTP ${res.status}`);
  const data = await res.json();
  const c = data.current;
  return {
    temp: c.temperature_2m,
    humidity: c.relative_humidity_2m,
    wind: c.wind_speed_10m,
    cloud: c.cloud_cover,
    precip: c.precipitation,
    isDay: c.is_day === 1,
    code: c.weather_code,
    kind: precipKind(c.weather_code),
    utcOffset: data.utc_offset_seconds,
  };
}

export function precipKind(code) {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
  return null;
}

export function describeCode(code) {
  const c = t('codes');
  if (code === 0) return c.clear;
  if (code === 1) return c.mainly;
  if (code === 2) return c.partly;
  if (code === 3) return c.overcast;
  if (code === 45 || code === 48) return c.fog;
  if (code >= 51 && code <= 57) return c.drizzle;
  if (code >= 61 && code <= 67) return c.rain;
  if (code >= 71 && code <= 77) return c.snow;
  if (code >= 80 && code <= 82) return c.showers;
  if (code === 85 || code === 86) return c.snowShowers;
  if (code >= 95) return c.storm;
  return '';
}

/** Τοπική ώρα της πόλης, από τη διαφορά της από το UTC. */
export function localTime(utcOffsetSeconds) {
  const d = new Date(Date.now() + utcOffsetSeconds * 1000);
  return d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });
}
