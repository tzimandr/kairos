import { PRESETS, searchCities, getWeather, describeCode, localTime } from './weather.js';
import { loadFavorites, saveFavorites, defaultFavorites, isFavorite, toggleFavorite, moveFavorite, cityKey, FAVORITES_MAX } from './favorites.js';
import { weatherToMusic } from './mapping.js';
import { Engine } from './audio/engine.js';
import { Visuals } from './visuals.js';
import { $, renderFavorites, setFavButton, renderMapping, renderCity, setStatus, setPlaying, setupSearch, renderUnitPicker } from './ui.js';
import { UNIT_OPTIONS, loadUnits, saveUnits, formatMeasure } from './units.js';

const REFRESH_MS = 10 * 60 * 1000;
const STORAGE_KEY = 'poli-mousiki:city';

const engine = new Engine();
const visuals = new Visuals($('sky'), () => engine.analyser);
engine.onNote((ev) => visuals.noteEvent(ev));

const state = {
  city: null,
  weather: null,
  custom: false,
  playing: false,
  favorites: loadFavorites(),
  units: loadUnits(),
  music: null,
  editing: false,
};

function renderFavs() {
  renderFavorites(state.favorites, {
    currentKey: state.custom || !state.city ? null : cityKey(state.city),
    keyOf: cityKey,
    editing: state.editing,
    onPick: selectCity,
    onRemove: (city) => setFavorites(toggleFavorite(state.favorites, city)),
    onMove: (i, d) => setFavorites(moveFavorite(state.favorites, i, d)),
    onToggleEdit: () => {
      state.editing = !state.editing;
      renderFavs();
    },
    onReset: () => setFavorites(defaultFavorites()),
  });
  setFavButton({
    visible: !state.custom && !!state.city,
    active: isFavorite(state.favorites, state.city),
    full: state.favorites.length >= FAVORITES_MAX,
  });
}

function setFavorites(list) {
  state.favorites = list;
  if (!list.length) state.editing = false;
  saveFavorites(list);
  renderFavs();
}

// Σταθερός «σπόρος» ανά πόλη, ώστε κάθε πόλη να έχει τη δική της σιλουέτα.
const seedFor = (name) => [...name].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) | 0, 17);

function customWeather() {
  const v = (id) => Number($(id).value);
  const precip = v('c-precip');
  return {
    temp: v('c-temp'),
    wind: v('c-wind'),
    humidity: v('c-humidity'),
    cloud: v('c-cloud'),
    precip,
    isDay: !$('c-night').checked,
    kind: precip > 0 ? ($('c-snow').checked ? 'snow' : 'rain') : null,
  };
}

function apply({ transition = false } = {}) {
  const w = state.custom ? customWeather() : state.weather;
  if (!w) return;
  const music = weatherToMusic(w);
  engine.update(music, { transition });
  visuals.setMusic(music, seedFor(state.custom ? 'custom' : state.city.name));
  state.music = music;
  renderMapping(music.explain, fmt);
  renderHeader();
}

function renderHeader() {
  if (state.custom) {
    renderCity('Δικός σου καιρός', 'Κούνησε τα ρυθμιστικά και άκου την αλλαγή');
    return;
  }
  const { city, weather } = state;
  if (!city || !weather) return;
  const parts = [city.country, `${localTime(weather.utcOffset)} τοπική ώρα`, describeCode(weather.code)];
  renderCity(city.name, parts.filter(Boolean).join(' · '));
}

async function selectCity(city) {
  state.city = city;
  renderFavs();
  setStatus('Φέρνω τον καιρό…');
  try {
    state.weather = await getWeather(city.lat, city.lon);
    setStatus('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(city));
    } catch {
      /* δεν πειράζει */
    }
    if (state.custom) toggleCustom(false);
    apply({ transition: state.playing });
  } catch (err) {
    console.error(err);
    setStatus('Δεν μπόρεσα να φέρω τον καιρό. Έλεγξε τη σύνδεση και δοκίμασε ξανά.');
    renderCity(city.name, '');
  }
}

function toggleCustom(force) {
  state.custom = force ?? !state.custom;
  $('custom').hidden = !state.custom;
  $('customToggle').setAttribute('aria-expanded', String(state.custom));
  if (state.custom && state.weather) {
    // Ξεκινά από τον τρέχοντα πραγματικό καιρό
    const w = state.weather;
    $('c-temp').value = Math.round(w.temp);
    $('c-wind').value = Math.round(w.wind);
    $('c-humidity').value = Math.round(w.humidity);
    $('c-cloud').value = Math.round(w.cloud);
    $('c-precip').value = w.precip;
    $('c-snow').checked = w.kind === 'snow';
    $('c-night').checked = !w.isDay;
  }
  updateOutputs();
  renderFavs();
  apply({ transition: state.playing });
}

const fmt = (type, value) => formatMeasure(type, value, state.units);

function updateOutputs() {
  const types = { temp: 'temp', wind: 'wind', humidity: 'percent', cloud: 'percent', precip: 'precip' };
  for (const [k, type] of Object.entries(types)) {
    $(`o-${k}`).textContent = fmt(type, Number($(`c-${k}`).value));
  }
}

function setUnit(type, id) {
  state.units = { ...state.units, [type]: id };
  saveUnits(state.units);
  updateOutputs();
  if (state.music) renderMapping(state.music.explain, fmt);
}

// ---------- συμβάντα ----------

$('play').addEventListener('click', async () => {
  try {
    if (state.playing) {
      engine.stop();
      state.playing = false;
    } else {
      await engine.start();
      state.playing = true;
    }
    setPlaying(state.playing);
  } catch (err) {
    console.error(err);
    setStatus('Ο browser δεν επέτρεψε την αναπαραγωγή ήχου.');
  }
});

$('vol').addEventListener('input', (e) => engine.setVolume(Number(e.target.value)));
$('amb').addEventListener('input', (e) => engine.setAmbience(Number(e.target.value)));
$('fav').addEventListener('click', () => {
  if (state.city) setFavorites(toggleFavorite(state.favorites, state.city));
});
$('customToggle').addEventListener('click', () => toggleCustom());

for (const input of $('custom').querySelectorAll('input')) {
  input.addEventListener('input', () => {
    updateOutputs();
    apply();
  });
}

// Space = play/pause (όταν δεν γράφεις σε πεδίο)
addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !['INPUT', 'BUTTON', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    $('play').click();
  }
});

// Ανανέωση καιρού και ώρας
setInterval(async () => {
  if (!state.city || state.custom) return;
  try {
    state.weather = await getWeather(state.city.lat, state.city.lon);
    apply();
  } catch {
    /* θα ξαναδοκιμάσει στον επόμενο κύκλο */
  }
}, REFRESH_MS);
setInterval(renderHeader, 30 * 1000);

// ---------- εκκίνηση ----------

renderFavs();
setupSearch(searchCities, selectCity);
engine.setVolume(Number($('vol').value));
engine.setAmbience(Number($('amb').value));
renderUnitPicker(UNIT_OPTIONS, state.units, setUnit);
updateOutputs();

let start = state.favorites[0] || PRESETS[0];
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved.name === 'string' && Number.isFinite(saved.lat) && Number.isFinite(saved.lon)) start = saved;
} catch {
  /* χρήση προεπιλογής */
}
selectCity(start);
