// Πώς ο καιρός γίνεται μουσική. Όλες οι αντιστοιχίσεις είναι εδώ,
// ώστε να τις αλλάζεις από ένα σημείο.

// Οι αρχαίοι ελληνικοί τρόποι, από τον πιο σκοτεινό στον πιο φωτεινό.
export const MODES = [
  { name: 'Φρύγιος', steps: [0, 1, 3, 5, 7, 8, 10] },
  { name: 'Αιολικός', steps: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Δώριος', steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Μιξολύδιος', steps: [0, 2, 4, 5, 7, 9, 10] },
  { name: 'Ιωνικός', steps: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Λύδιος', steps: [0, 2, 4, 6, 7, 9, 11] },
];

const NOTE_NAMES = ['Ντο', 'Ντο♯', 'Ρε', 'Μι♭', 'Μι', 'Φα', 'Φα♯', 'Σολ', 'Λα♭', 'Λα', 'Σι♭', 'Σι'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const norm = (v, lo, hi) => clamp((v - lo) / (hi - lo), 0, 1);
const round1 = (v) => Math.round(v * 10) / 10;

export function weatherToMusic(w) {
  const night = !w.isDay;

  // Θερμοκρασία → τρόπος και τονικότητα
  const temp = norm(w.temp, -15, 38);
  const modeIndex = clamp(Math.round(temp * 5) - (night ? 1 : 0), 0, 5);
  const mode = MODES[modeIndex];
  const root = 45 + Math.round(temp * 7); // από Λα2 (κρύο) έως Μι3 (ζέστη)

  // Άνεμος → tempo, πυκνότητα νοτών, ριπές θορύβου
  const wind = norm(w.wind, 0, 50);
  const bpm = Math.round((54 + wind * 66) * (night ? 0.85 : 1));
  const density = 0.18 + wind * 0.5;
  const gust = wind;

  // Υγρασία → αντήχηση
  const humid = norm(w.humidity, 20, 100);
  const reverbMix = 0.15 + humid * 0.55;
  const reverbDecay = 2 + humid * 5;

  // Νέφωση → φωτεινότητα (συχνότητα αποκοπής του φίλτρου)
  const cloud = clamp(w.cloud / 100, 0, 1);
  const cutoff = Math.round((4800 - cloud * 3400) * (night ? 0.65 : 1));

  // Υετός → σταγόνες ή χιονονιφάδες
  let kind = w.kind;
  if (!kind && w.precip > 0) kind = 'rain';
  let amount = clamp(w.precip / 2.5, 0, 1);
  if (kind && amount < 0.25) amount = 0.25;
  const rain = kind === 'rain' ? amount : 0;
  const snow = kind === 'snow' ? amount : 0;

  const explain = [
    {
      label: 'Θερμοκρασία',
      value: `${round1(w.temp)}°C`,
      effect: `${mode.name} τρόπος σε ${NOTE_NAMES[root % 12]}`,
    },
    {
      label: 'Άνεμος',
      value: `${Math.round(w.wind)} km/h`,
      effect: `${bpm} BPM${wind > 0.4 ? ', ριπές θορύβου' : ''}`,
    },
    {
      label: 'Υγρασία',
      value: `${Math.round(w.humidity)}%`,
      effect: `Αντήχηση ${round1(reverbDecay).toLocaleString('el-GR')} δευτ.`,
    },
    {
      label: 'Νέφωση',
      value: `${Math.round(w.cloud)}%`,
      effect: cloud < 0.3 ? 'Λαμπερός, ανοιχτός ήχος' : cloud < 0.7 ? 'Μισοσκότεινος ήχος' : 'Θαμπός, βελούδινος ήχος',
    },
    {
      label: 'Υετός',
      value: `${round1(w.precip).toLocaleString('el-GR')} mm`,
      effect: kind === 'snow' ? 'Χιονονιφάδες στα ψηλά' : kind === 'rain' ? 'Σταγόνες στα κρουστά' : 'Χωρίς κρουστά',
    },
    {
      label: night ? 'Νύχτα' : 'Μέρα',
      value: night ? '☾' : '☀',
      effect: night ? 'Πιο αργά, βαθύ drone στο μπάσο' : 'Ζωηρή μελωδία',
    },
  ];

  return {
    mode, root, bpm, density, gust,
    reverbMix, reverbDecay, cutoff,
    rain, snow, night,
    // κανονικοποιημένες τιμές για τα οπτικά
    temp, wind, cloud,
    explain,
  };
}
