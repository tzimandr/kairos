// Μονάδες μέτρησης. Ο καιρός και η μουσική δουλεύουν πάντα εσωτερικά σε
// μετρικές μονάδες (°C, km/h, mm). Εδώ γίνεται μόνο η μετατροπή για εμφάνιση.

import { t, locale } from './i18n.js';

const KEY = 'kairos:units';

/** Οι επιλογές, με ετικέτες στη γλώσσα της διεπαφής. */
export function unitOptions() {
  return {
    temp: {
      label: t('w.temp'),
      options: [
        { id: 'c', label: '°C' },
        { id: 'f', label: '°F' },
      ],
    },
    wind: {
      label: t('w.wind'),
      options: [
        { id: 'kmh', label: 'km/h' },
        { id: 'ms', label: 'm/s' },
        { id: 'mph', label: 'mph' },
        { id: 'kn', label: t('unit.knots') },
        { id: 'bft', label: t('unit.bft') },
      ],
    },
    precip: {
      label: t('w.precip'),
      options: [
        { id: 'mm', label: 'mm' },
        { id: 'in', label: t('unit.inches') },
      ],
    },
  };
}

const METRIC = { temp: 'c', wind: 'kmh', precip: 'mm' };
const IMPERIAL = { temp: 'f', wind: 'mph', precip: 'in' };

/** Προεπιλογή: αυτοκρατορικές μονάδες μόνο για browser σε en-US, αλλιώς μετρικές. */
function defaults() {
  const lang = (navigator.language || '').toLowerCase();
  return lang === 'en-us' ? { ...IMPERIAL } : { ...METRIC };
}

const isValid = (type, id) => unitOptions()[type]?.options.some((o) => o.id === id);

export function loadUnits() {
  const units = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    for (const type of Object.keys(units)) {
      if (isValid(type, saved?.[type])) units[type] = saved[type];
    }
  } catch {
    /* χρήση προεπιλογών */
  }
  return units;
}

export function saveUnits(units) {
  try {
    localStorage.setItem(KEY, JSON.stringify(units));
  } catch {
    /* ισχύει μέχρι να κλείσει η σελίδα */
  }
}

// Όρια κλίμακας Μποφόρ σε km/h (άνω όριο κάθε βαθμού, από 0 έως 11).
const BEAUFORT_KMH = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];

export function beaufort(kmh) {
  const i = BEAUFORT_KMH.findIndex((max) => kmh < max);
  return i === -1 ? 12 : i;
}

const num = (v, digits = 0) =>
  v.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Μορφοποιεί μια τιμή σε μετρικές μονάδες σύμφωνα με τις επιλογές του χρήστη. */
export function formatMeasure(type, value, units) {
  switch (type) {
    case 'temp':
      return units.temp === 'f' ? `${num(value * 1.8 + 32)}°F` : `${num(value, Number.isInteger(value) ? 0 : 1)}°C`;
    case 'wind':
      switch (units.wind) {
        case 'ms': return `${num(value / 3.6, 1)} m/s`;
        case 'mph': return `${num(value / 1.609344)} mph`;
        case 'kn': return `${num(value / 1.852)} ${t('unit.knots')}`;
        case 'bft': return `${beaufort(value)} ${t('unit.bft')}`;
        default: return `${num(value)} km/h`;
      }
    case 'precip':
      return units.precip === 'in' ? `${num(value / 25.4, 2)} in` : `${num(value, 1)} mm`;
    case 'percent':
      return `${num(value)}%`;
    default:
      return String(value);
  }
}
