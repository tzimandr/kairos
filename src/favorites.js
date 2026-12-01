// Οι πόλεις στο πάνω μέρος της σελίδας. Ο χρήστης προσθέτει (☆ δίπλα στο όνομα
// της πόλης), αφαιρεί και αλλάζει σειρά. Αποθηκεύονται στον browser.

import { PRESETS, withTranslations } from './weather.js';

const KEY = 'poli-mousiki:favorites';
const MAX = 12;

/** Ταυτότητα πόλης: συντεταγμένες με ακρίβεια ~1 km. */
export const cityKey = (c) => `${c.lat.toFixed(2)},${c.lon.toFixed(2)}`;

const valid = (c) =>
  c && typeof c.name === 'string' && Number.isFinite(c.lat) && Number.isFinite(c.lon);

export function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved.filter(valid).slice(0, MAX).map(withTranslations);
  } catch {
    /* χρήση προεπιλογών */
  }
  return PRESETS.map((c) => ({ ...c }));
}

export function saveFavorites(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* χωρίς αποθήκευση: η λίστα ισχύει μέχρι να κλείσει η σελίδα */
  }
}

export const defaultFavorites = () => PRESETS.map((c) => ({ ...c }));

export const isFavorite = (list, city) => !!city && list.some((c) => cityKey(c) === cityKey(city));

export function toggleFavorite(list, city) {
  if (isFavorite(list, city)) return list.filter((c) => cityKey(c) !== cityKey(city));
  if (list.length >= MAX) return list;
  const { name, country = '', region = '', names, countries, lat, lon } = city;
  return [...list, { name, country, region, names, countries, lat, lon }];
}

export function moveFavorite(list, index, delta) {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export const FAVORITES_MAX = MAX;
