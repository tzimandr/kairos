// Δεδομένα καιρού από το Open-Meteo (δωρεάν, χωρίς API key).

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const PRESETS = [
  { name: 'Πάτρα', country: 'Ελλάδα', lat: 38.2466, lon: 21.7346 },
  { name: 'Αθήνα', country: 'Ελλάδα', lat: 37.9838, lon: 23.7275 },
  { name: 'Ρέικιαβικ', country: 'Ισλανδία', lat: 64.1466, lon: -21.9426 },
  { name: 'Τόκιο', country: 'Ιαπωνία', lat: 35.6762, lon: 139.6503 },
  { name: 'Κάιρο', country: 'Αίγυπτος', lat: 30.0444, lon: 31.2357 },
  { name: 'Ρίο ντε Τζανέιρο', country: 'Βραζιλία', lat: -22.9068, lon: -43.1729 },
];

export async function searchCities(query) {
  const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=6&language=el&format=json`;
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
  if (code === 0) return 'Καθαρός ουρανός';
  if (code === 1) return 'Κυρίως αίθριος';
  if (code === 2) return 'Μερική νέφωση';
  if (code === 3) return 'Συννεφιά';
  if (code === 45 || code === 48) return 'Ομίχλη';
  if (code >= 51 && code <= 57) return 'Ψιχάλα';
  if (code >= 61 && code <= 67) return 'Βροχή';
  if (code >= 71 && code <= 77) return 'Χιόνι';
  if (code >= 80 && code <= 82) return 'Μπόρες';
  if (code === 85 || code === 86) return 'Χιονοπτώσεις';
  if (code >= 95) return 'Καταιγίδα';
  return '';
}

/** Τοπική ώρα της πόλης, από τη διαφορά της από το UTC. */
export function localTime(utcOffsetSeconds) {
  const d = new Date(Date.now() + utcOffsetSeconds * 1000);
  return d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });
}
