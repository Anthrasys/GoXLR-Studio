import type { EqFrequency } from '../types/goxlr';

export interface Sm7bPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  gainDb: number;
  gate: {
    enabled: boolean;
    threshold: number;
    attenuation: number;
    attackIdx: number;   // index in GATE_TIMES_MS
    releaseIdx: number;  // index in GATE_TIMES_MS
  };
  eq: Record<EqFrequency, number>;
  compressor: {
    threshold: number;
    ratioIdx: number;    // index in COMP_RATIOS
    attackIdx: number;   // index in COMP_ATTACK_MS
    releaseIdx: number;  // index in COMP_RELEASE_MS
    makeupGain: number;
  };
  deesser: number;
}

/**
 * Presets calibrés spécifiquement pour un Shure SM7B branché en direct
 * sur le préampli Midas de la GoXLR (sans Cloudlifter / FetHead).
 */
export const SM7B_PRESETS: Sm7bPreset[] = [
  {
    id: 'broadcast-radio',
    name: 'SM7B Broadcast Radio',
    badge: 'Recommandé',
    description: 'Voix chaude, punchy et pro. Nettoie le bas-médium (250 Hz) et ouvre la présence du SM7B.',
    gainDb: 58,
    gate: {
      enabled: true,
      threshold: -46,
      attenuation: 85,
      attackIdx: 0,   // 10ms
      releaseIdx: 19, // 200ms
    },
    eq: {
      Equalizer31Hz: -6,
      Equalizer63Hz: -3,
      Equalizer125Hz: 1,
      Equalizer250Hz: -3,
      Equalizer500Hz: -1,
      Equalizer1KHz: 0,
      Equalizer2KHz: 2,
      Equalizer4KHz: 3,
      Equalizer8KHz: 2,
      Equalizer16KHz: 1,
    },
    compressor: {
      threshold: -20,
      ratioIdx: 8,    // 3.2:1
      attackIdx: 3,   // 4ms
      releaseIdx: 9,  // 100ms
      makeupGain: 6,
    },
    deesser: 35,
  },
  {
    id: 'gaming-discord',
    name: 'SM7B Gaming / Discord',
    badge: 'Anti-clavier',
    description: 'Coupe-bas franc contre le bras et le clavier mécanique, gate net et intelligibilité maximale.',
    gainDb: 56,
    gate: {
      enabled: true,
      threshold: -42,
      attenuation: 100,
      attackIdx: 0,   // 10ms
      releaseIdx: 13, // 140ms
    },
    eq: {
      Equalizer31Hz: -9,
      Equalizer63Hz: -6,
      Equalizer125Hz: -2,
      Equalizer250Hz: -4,
      Equalizer500Hz: -1,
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
      makeupGain: 5,
    },
    deesser: 45,
  },
  {
    id: 'podcast-naturel',
    name: 'SM7B Podcast Naturel',
    badge: 'Équilibré',
    description: 'Traitement doux qui respecte le grain naturel du SM7B avec une compression transparente.',
    gainDb: 57,
    gate: {
      enabled: true,
      threshold: -50,
      attenuation: 70,
      attackIdx: 1,   // 20ms
      releaseIdx: 21, // 300ms
    },
    eq: {
      Equalizer31Hz: -4,
      Equalizer63Hz: -1,
      Equalizer125Hz: 2,
      Equalizer250Hz: -2,
      Equalizer500Hz: 0,
      Equalizer1KHz: 0,
      Equalizer2KHz: 1,
      Equalizer4KHz: 2,
      Equalizer8KHz: 1,
      Equalizer16KHz: 1,
    },
    compressor: {
      threshold: -22,
      ratioIdx: 7,    // 2.5:1
      attackIdx: 7,   // 8ms
      releaseIdx: 11, // 140ms
      makeupGain: 4,
    },
    deesser: 25,
  },
  {
    id: 'voix-grave',
    name: 'SM7B Chaleur & Profondeur',
    badge: 'Warm',
    description: 'Met en valeur les graves propres (63–125 Hz) sans boue dans les 250 Hz, parfait pour voix posée.',
    gainDb: 58,
    gate: {
      enabled: true,
      threshold: -47,
      attenuation: 80,
      attackIdx: 0,   // 10ms
      releaseIdx: 20, // 250ms
    },
    eq: {
      Equalizer31Hz: -3,
      Equalizer63Hz: 2,
      Equalizer125Hz: 3,
      Equalizer250Hz: -3,
      Equalizer500Hz: -1,
      Equalizer1KHz: 0,
      Equalizer2KHz: 2,
      Equalizer4KHz: 2,
      Equalizer8KHz: 1,
      Equalizer16KHz: 0,
    },
    compressor: {
      threshold: -20,
      ratioIdx: 8,    // 3.2:1
      attackIdx: 5,   // 6ms
      releaseIdx: 10, // 115ms
      makeupGain: 5,
    },
    deesser: 30,
  },
  {
    id: 'flat-brut',
    name: 'SM7B Neutre / Brut',
    badge: 'Reset',
    description: 'Gain SM7B direct (58 dB) avec EQ plat, gate désactivé et compresseur neutre pour partir de zéro.',
    gainDb: 58,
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
      ratioIdx: 0,    // 1.0:1
      attackIdx: 5,
      releaseIdx: 9,
      makeupGain: 0,
    },
    deesser: 0,
  },
];
