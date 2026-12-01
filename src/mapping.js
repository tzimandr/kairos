// Πώς ο καιρός γίνεται μουσική. Όλες οι αντιστοιχίσεις είναι εδώ,
// ώστε να τις αλλάζεις από ένα σημείο.

import { t, locale } from "./i18n.js";

// Οι αρχαίοι ελληνικοί τρόποι, από τον πιο σκοτεινό στον πιο φωτεινό.
// Τα ονόματά τους (και των νοτών) βρίσκονται στο i18n.js.
export const MODES = [
  { steps: [0, 1, 3, 5, 7, 8, 10] }, // Φρύγιος
  { steps: [0, 2, 3, 5, 7, 8, 10] }, // Αιολικός
  { steps: [0, 2, 3, 5, 7, 9, 10] }, // Δώριος
  { steps: [0, 2, 4, 5, 7, 9, 10] }, // Μιξολύδιος
  { steps: [0, 2, 4, 5, 7, 9, 11] }, // Ιωνικός
  { steps: [0, 2, 4, 6, 7, 9, 11] }, // Λύδιος
];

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
  if (!kind && w.precip > 0) kind = "rain";
  let amount = clamp(w.precip / 2.5, 0, 1);
  if (kind && amount < 0.25) amount = 0.25;
  const rain = kind === "rain" ? amount : 0;
  const snow = kind === "snow" ? amount : 0;

  const explain = [
    {
      label: t("w.temp"),
      measure: ["temp", round1(w.temp)],
      effect: t("fx.mode", {
        mode: t("modes")[modeIndex],
        note: t("notes")[root % 12],
      }),
    },
    {
      label: t("w.wind"),
      measure: ["wind", w.wind],
      effect: t("fx.bpm", { bpm }) + (wind > 0.4 ? t("fx.gusts") : ""),
    },
    {
      label: t("w.humidity"),
      measure: ["percent", Math.round(w.humidity)],
      effect: t("fx.reverb", {
        sec: round1(reverbDecay).toLocaleString(locale()),
      }),
    },
    {
      label: t("w.cloud"),
      measure: ["percent", Math.round(w.cloud)],
      effect: t(
        cloud < 0.3 ? "fx.bright" : cloud < 0.7 ? "fx.half" : "fx.dull",
      ),
    },
    {
      label: t("w.precip"),
      measure: ["precip", w.precip],
      effect: t(
        kind === "snow" ? "fx.snow" : kind === "rain" ? "fx.rain" : "fx.dry",
      ),
    },
    {
      label: t(night ? "w.night" : "w.day"),
      value: night ? "☾" : "☀",
      effect: t(night ? "fx.night" : "fx.day"),
    },
  ];

  return {
    mode,
    root,
    bpm,
    density,
    gust,
    reverbMix,
    reverbDecay,
    cutoff,
    rain,
    snow,
    night,
    // κανονικοποιημένες τιμές για τα οπτικά
    temp,
    wind,
    cloud,
    explain,
  };
}
