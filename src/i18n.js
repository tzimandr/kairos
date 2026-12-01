// Μεταφράσεις (ελληνικά / αγγλικά).
// Στατικά κείμενα: στο index.html με data-i18n (κείμενο), data-i18n-placeholder,
// data-i18n-aria (aria-label) και data-i18n-title. Δυναμικά κείμενα: t('key', {vars}).

const KEY = 'kairos:lang';

const STRINGS = {
  el: {
    'meta.title': 'Kairos · Η πόλη ως μουσική',
    'meta.description': 'Ο ζωντανός καιρός μιας πόλης γίνεται ατελείωτη ambient μουσική.',
    tagline: 'Η πόλη ως μουσική: ο καιρός της, παιγμένος ζωντανά',
    'lang.label': 'Γλώσσα',
    'search.label': 'Αναζήτηση πόλης',
    'search.placeholder': 'Γράψε μια πόλη…',
    'search.empty': 'Δεν βρέθηκε πόλη',
    'favs.label': 'Αγαπημένες πόλεις',
    'favs.edit': 'Επεξεργασία',
    'favs.done': 'Τέλος',
    'favs.reset': 'Επαναφορά προεπιλογών',
    'favs.hint': 'Πρόσθεσε πόλεις με το ☆ δίπλα στο όνομα της πόλης',
    'favs.left': 'Μετακίνηση αριστερά',
    'favs.right': 'Μετακίνηση δεξιά',
    'favs.remove': 'Αφαίρεση',
    'fav.add': 'Προσθήκη στις αγαπημένες',
    'fav.remove': 'Αφαίρεση από τις αγαπημένες',
    'fav.full': 'Η λίστα είναι γεμάτη',
    loading: 'Φόρτωση…',
    'status.fetching': 'Φέρνω τον καιρό…',
    'status.error': 'Δεν μπόρεσα να φέρω τον καιρό. Έλεγξε τη σύνδεση και δοκίμασε ξανά.',
    'status.audio': 'Ο browser δεν επέτρεψε την αναπαραγωγή ήχου.',
    'city.localTime': '{time} τοπική ώρα',
    'custom.name': 'Δικός σου καιρός',
    'custom.meta': 'Κούνησε τα ρυθμιστικά και άκου την αλλαγή',
    'custom.title': 'Φτιάξε δικό σου καιρό',
    'custom.snow': 'Χιόνι αντί για βροχή',
    'custom.night': 'Νύχτα',
    'panel.title': 'Τι ακούς',
    'units.title': 'Μονάδες μέτρησης',
    'w.temp': 'Θερμοκρασία',
    'w.wind': 'Άνεμος',
    'w.humidity': 'Υγρασία',
    'w.cloud': 'Νέφωση',
    'w.precip': 'Υετός',
    'w.day': 'Μέρα',
    'w.night': 'Νύχτα',
    'fx.mode': '{mode} τρόπος σε {note}',
    'fx.bpm': '{bpm} BPM',
    'fx.gusts': ', ριπές θορύβου',
    'fx.reverb': 'Αντήχηση {sec} δευτ.',
    'fx.bright': 'Λαμπερός, ανοιχτός ήχος',
    'fx.half': 'Μισοσκότεινος ήχος',
    'fx.dull': 'Θαμπός, βελούδινος ήχος',
    'fx.snow': 'Χιονονιφάδες στα ψηλά',
    'fx.rain': 'Σταγόνες στα κρουστά',
    'fx.dry': 'Χωρίς κρουστά',
    'fx.night': 'Πιο αργά, βαθύ drone στο μπάσο',
    'fx.day': 'Ζωηρή μελωδία',
    'play.start': 'Άκου την πόλη',
    'play.pause': 'Παύση',
    volume: 'Ένταση',
    ambience: 'Ατμόσφαιρα',
    'ambience.hint': 'Πόσο ακούγονται άνεμος και βροχή',
    'custom.toggle': 'Δικός σου καιρός',
    credit: 'Καιρός:',
    'unit.knots': 'κόμβοι',
    'unit.bft': 'Μποφόρ',
    'unit.inches': 'ίντσες',
    modes: ['Φρύγιος', 'Αιολικός', 'Δώριος', 'Μιξολύδιος', 'Ιωνικός', 'Λύδιος'],
    notes: ['Ντο', 'Ντο♯', 'Ρε', 'Μι♭', 'Μι', 'Φα', 'Φα♯', 'Σολ', 'Λα♭', 'Λα', 'Σι♭', 'Σι'],
    codes: {
      clear: 'Καθαρός ουρανός', mainly: 'Κυρίως αίθριος', partly: 'Μερική νέφωση', overcast: 'Συννεφιά',
      fog: 'Ομίχλη', drizzle: 'Ψιχάλα', rain: 'Βροχή', snow: 'Χιόνι', showers: 'Μπόρες',
      snowShowers: 'Χιονοπτώσεις', storm: 'Καταιγίδα',
    },
  },
  en: {
    'meta.title': 'Kairos · The city as music',
    'meta.description': "A city's live weather turned into endless ambient music.",
    tagline: 'The city as music: its weather, played live',
    'lang.label': 'Language',
    'search.label': 'Search for a city',
    'search.placeholder': 'Type a city…',
    'search.empty': 'No city found',
    'favs.label': 'Favourite cities',
    'favs.edit': 'Edit',
    'favs.done': 'Done',
    'favs.reset': 'Restore defaults',
    'favs.hint': 'Add cities with the ☆ next to the city name',
    'favs.left': 'Move left',
    'favs.right': 'Move right',
    'favs.remove': 'Remove',
    'fav.add': 'Add to favourites',
    'fav.remove': 'Remove from favourites',
    'fav.full': 'The list is full',
    loading: 'Loading…',
    'status.fetching': 'Fetching the weather…',
    'status.error': "Couldn't fetch the weather. Check your connection and try again.",
    'status.audio': "The browser didn't allow audio playback.",
    'city.localTime': '{time} local time',
    'custom.name': 'Your own weather',
    'custom.meta': 'Move the sliders and hear the change',
    'custom.title': 'Make your own weather',
    'custom.snow': 'Snow instead of rain',
    'custom.night': 'Night',
    'panel.title': "What you're hearing",
    'units.title': 'Units',
    'w.temp': 'Temperature',
    'w.wind': 'Wind',
    'w.humidity': 'Humidity',
    'w.cloud': 'Cloud cover',
    'w.precip': 'Precipitation',
    'w.day': 'Day',
    'w.night': 'Night',
    'fx.mode': '{mode} mode in {note}',
    'fx.bpm': '{bpm} BPM',
    'fx.gusts': ', noise gusts',
    'fx.reverb': '{sec} s reverb',
    'fx.bright': 'Bright, open sound',
    'fx.half': 'Half-shaded sound',
    'fx.dull': 'Muted, velvety sound',
    'fx.snow': 'Snowflakes up high',
    'fx.rain': 'Raindrops on percussion',
    'fx.dry': 'No percussion',
    'fx.night': 'Slower, deep bass drone',
    'fx.day': 'Lively melody',
    'play.start': 'Hear the city',
    'play.pause': 'Pause',
    volume: 'Volume',
    ambience: 'Ambience',
    'ambience.hint': 'How loud the wind and rain are',
    'custom.toggle': 'Your own weather',
    credit: 'Weather:',
    'unit.knots': 'knots',
    'unit.bft': 'Beaufort',
    'unit.inches': 'inches',
    modes: ['Phrygian', 'Aeolian', 'Dorian', 'Mixolydian', 'Ionian', 'Lydian'],
    notes: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
    codes: {
      clear: 'Clear sky', mainly: 'Mainly clear', partly: 'Partly cloudy', overcast: 'Overcast',
      fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', showers: 'Showers',
      snowShowers: 'Snow showers', storm: 'Thunderstorm',
    },
  },
};

export const LANGS = ['el', 'en'];
const LOCALES = { el: 'el-GR', en: 'en-GB' };

let lang = initialLang();

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* χωρίς αποθήκευση */
  }
  return (navigator.language || '').toLowerCase().startsWith('el') ? 'el' : 'en';
}

export const getLang = () => lang;
export const locale = () => LOCALES[lang];

export function setLang(next) {
  if (!LANGS.includes(next)) return;
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* χωρίς αποθήκευση */
  }
}

/** Μετάφραση κλειδιού, με αντικατάσταση {μεταβλητών}. Επιστρέφει και πίνακες/αντικείμενα. */
export function t(key, vars) {
  const value = STRINGS[lang][key] ?? STRINGS.el[key] ?? key;
  if (typeof value !== 'string' || !vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? vars[name] : `{${name}}`));
}

/** Ενημερώνει όλα τα στατικά κείμενα της σελίδας. */
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  for (const node of root.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of root.querySelectorAll('[data-i18n-placeholder]')) node.placeholder = t(node.dataset.i18nPlaceholder);
  for (const node of root.querySelectorAll('[data-i18n-aria]')) node.setAttribute('aria-label', t(node.dataset.i18nAria));
  for (const node of root.querySelectorAll('[data-i18n-title]')) node.title = t(node.dataset.i18nTitle);
}
