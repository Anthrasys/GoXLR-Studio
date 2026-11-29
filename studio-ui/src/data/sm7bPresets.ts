import type { EqFrequency } from '../types/goxlr';

export interface Sm7bPreset {
  id: string;
  name: string;
  shortName: string;
  hero?: boolean;
  summary: string;
  gainDb: number;
  gate: {
    enabled: boolean;
    threshold: number;
    attenuation: number;
    attackIdx: number;
    releaseIdx: number;
  };
  eq: Record<EqFrequency, number>;
  compressor: {
    threshold: number;
    ratioIdx: number;
    attackIdx: number;
    releaseIdx: number;
    makeupGain: number;
  };
  deesser: number;
}

/**
 * Presets calibrés pour Shure SM7B en direct sur GoXLR.
 * Le #1 ("Ma Voix SM7B") est calibré par analyse spectrale des 6 enregistrements
 * de Romain (F0 ~104 Hz, pic 125 Hz à -29.2 dB, creux 2–4 kHz à -39.4 dB, bruit pièce -58.8 dB).
 */
export const SM7B_PRESETS: Sm7bPreset[] = [
  {
    id: 'ma-voix-goat',
    name: 'Ma Voix SM7B (Calibré Clean)',
    shortName: '★ Ma Voix SM7B',
    hero: true,
    summary: 'Calibré clean sur ta voix (F0 104 Hz) sans saturation : Gain 56 dB, de-mud -3 dB @ 250 Hz, présence douce +1/+2 dB @ 2–4 kHz, Gate -48 dB, Comp -18 dB (+4 dB).',
    gainDb: 56,
    gate: {
      enabled: true,
      threshold: -48,
      attenuation: 75,
      attackIdx: 0,   // 10ms
      releaseIdx: 20, // 250ms
    },
    eq: {
      Equalizer31Hz: -9,
      Equalizer63Hz: -5,
      Equalizer125Hz: -1,
      Equalizer250Hz: -3,
      Equalizer500Hz: -2,
      Equalizer1KHz: 0,
      Equalizer2KHz: 1,
      Equalizer4KHz: 2,
      Equalizer8KHz: 1,
      Equalizer16KHz: 0,
    },
    compressor: {
      threshold: -18,
      ratioIdx: 8,    // 3.2:1
      attackIdx: 5,   // 6ms
      releaseIdx: 10, // 115ms
      makeupGain: 4,
    },
    deesser: 28,
  },
  {
    id: 'gaming-discord',
    name: 'Gaming / Discord',
    shortName: 'Gaming / Discord',
    summary: 'Coupe-bas strict anti-clavier mécanique, gate réactif -42 dB et présence prononcée.',
    gainDb: 56,
    gate: {
      enabled: true,
      threshold: -42,
      attenuation: 100,
      attackIdx: 0,
      releaseIdx: 13,
    },
    eq: {
      Equalizer31Hz: -9,
      Equalizer63Hz: -6,
      Equalizer125Hz: -2,
      Equalizer250Hz: -5,
      Equalizer500Hz: -2,
      Equalizer1KHz: 1,
      Equalizer2KHz: 3,
      Equalizer4KHz: 4,
      Equalizer8KHz: 2,
      Equalizer16KHz: 0,
    },
    compressor: {
      threshold: -18,
      ratioIdx: 9,    // 4.0:1
      attackIdx: 2,   // 3ms
      releaseIdx: 8,  // 85ms
      makeupGain: 6,
    },
    deesser: 42,
  },
  {
    id: 'broadcast-radio',
    name: 'Broadcast Radio',
    shortName: 'Broadcast Radio',
    summary: 'Chaleur FM sur 125 Hz, compression plus dense et aigus satinés.',
    gainDb: 58,
    gate: {
      enabled: true,
      threshold: -46,
      attenuation: 85,
      attackIdx: 0,
      releaseIdx: 19,
    },
    eq: {
      Equalizer31Hz: -7,
      Equalizer63Hz: -2,
      Equalizer125Hz: 1,
      Equalizer250Hz: -4,
      Equalizer500Hz: -1,
      Equalizer1KHz: 0,
      Equalizer2KHz: 3,
      Equalizer4KHz: 4,
      Equalizer8KHz: 3,
      Equalizer16KHz: 1,
    },
    compressor: {
      threshold: -20,
      ratioIdx: 9,    // 4.0:1
      attackIdx: 3,   // 4ms
      releaseIdx: 9,  // 100ms
      makeupGain: 7,
    },
    deesser: 40,
  },
  {
    id: 'podcast-naturel',
    name: 'Podcast Naturel',
    shortName: 'Podcast Naturel',
    summary: 'Correction légère qui garde tout le grain naturel de ta voix baryton.',
    gainDb: 57,
    gate: {
      enabled: true,
      threshold: -49,
      attenuation: 70,
      attackIdx: 1,
      releaseIdx: 21,
    },
    eq: {
      Equalizer31Hz: -6,
      Equalizer63Hz: -3,
      Equalizer125Hz: 0,
      Equalizer250Hz: -2,
      Equalizer500Hz: -1,
      Equalizer1KHz: 0,
      Equalizer2KHz: 2,
      Equalizer4KHz: 2,
      Equalizer8KHz: 2,
      Equalizer16KHz: 1,
    },
    compressor: {
      threshold: -21,
      ratioIdx: 7,    // 2.5:1
      attackIdx: 6,   // 7ms
      releaseIdx: 11, // 140ms
      makeupGain: 4,
    },
    deesser: 28,
  },
  {
    id: 'flat-brut',
    name: 'Neutre / Brut',
    shortName: 'Flat',
    summary: 'Gain SM7B direct (57 dB) sans EQ ni compression pour partir de zéro.',
    gainDb: 57,
    gate: {
      enabled: false,
      threshold: -59,
      attenuation: 0,
      attackIdx: 0,
      releaseIdx: 19,
    },
    eq: {
      Equalizer31Hz: 0,
      Equalizer63Hz: 0,
      Equalizer125Hz: 0,
      Equalizer250Hz: 0,
      Equalizer500Hz: 0,
      Equalizer1KHz: 0,
      Equalizer2KHz: 0,
      Equalizer4KHz: 0,
      Equalizer8KHz: 0,
      Equalizer16KHz: 0,
    },
    compressor: {
      threshold: 0,
      ratioIdx: 0,
      attackIdx: 5,
      releaseIdx: 9,
      makeupGain: 0,
    },
    deesser: 0,
  },
];
