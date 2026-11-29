import type { MejaCardDeckId, MejaCardRank } from '../types';

export type MejaCardTone =
  | 'crimson'
  | 'rose'
  | 'obsidian'
  | 'joker'
  | 'emerald'
  | 'amber'
  | 'copper'
  | 'saffron'
  | 'chili'
  | 'sky'
  | 'indigo'
  | 'slate';

export interface MejaCardFaceDefinition {
  rank: MejaCardRank;
  label: string;
  shortCode: string;
  tone: MejaCardTone;
}

export interface MejaDeckDefinition {
  id: MejaCardDeckId;
  title: string;
  tagline: string;
  cards: Record<MejaCardRank, MejaCardFaceDefinition>;
}

export const MEJA_DEFAULT_DECK_ID: MejaCardDeckId = 'kartu_remi';

export const MEJA_DECK_ORDER: MejaCardDeckId[] = [
  'kartu_remi',
  'jajanan_pasar',
  'jajanan_sd',
  'kota_indonesia',
  'kerjaan_rumah',
];

export const MEJA_DECKS: Record<MejaCardDeckId, MejaDeckDefinition> = {
  kartu_remi: {
    id: 'kartu_remi',
    title: 'Kartu Remi (Default)',
    tagline: 'Potret istana klasik Raja, Ratu, As berbingkai emas & Joker beludru gelap.',
    cards: {
      raja: { rank: 'raja', label: 'Raja', shortCode: 'K', tone: 'crimson' },
      ratu: { rank: 'ratu', label: 'Ratu', shortCode: 'Q', tone: 'rose' },
      as: { rank: 'as', label: 'As', shortCode: 'A', tone: 'obsidian' },
      joker: { rank: 'joker', label: 'Joker', shortCode: 'W', tone: 'joker' },
    },
  },
  jajanan_pasar: {
    id: 'jajanan_pasar',
    title: 'Jajanan Pasar',
    tagline: 'Klepon, Lemper, Risoles gurih & Kue Tampah (Wild) khas subuh Nusantara.',
    cards: {
      raja: { rank: 'raja', label: 'Klepon', shortCode: 'KL', tone: 'emerald' },
      ratu: { rank: 'ratu', label: 'Lemper', shortCode: 'LM', tone: 'amber' },
      as: { rank: 'as', label: 'Risoles', shortCode: 'RS', tone: 'copper' },
      joker: { rank: 'joker', label: 'Kue Tampah', shortCode: 'W', tone: 'joker' },
    },
  },
  jajanan_sd: {
    id: 'jajanan_sd',
    title: 'Jajanan SD',
    tagline: 'Telur Gulung, Cimol pedas, Es Mambo & Gerobak Abang (Wild) penuh nostalgia.',
    cards: {
      raja: { rank: 'raja', label: 'Telur Gulung', shortCode: 'TG', tone: 'saffron' },
      ratu: { rank: 'ratu', label: 'Cimol', shortCode: 'CM', tone: 'chili' },
      as: { rank: 'as', label: 'Es Mambo', shortCode: 'EM', tone: 'sky' },
      joker: { rank: 'joker', label: 'Bonus Abang', shortCode: 'W', tone: 'joker' },
    },
  },
  kota_indonesia: {
    id: 'kota_indonesia',
    title: 'Kota di Indonesia',
    tagline: 'Jakarta, Bandung, Yogyakarta & Tiket Mudik (Wild) bertema poster perjalanan.',
    cards: {
      raja: { rank: 'raja', label: 'Jakarta', shortCode: 'JKT', tone: 'amber' },
      ratu: { rank: 'ratu', label: 'Bandung', shortCode: 'BDG', tone: 'emerald' },
      as: { rank: 'as', label: 'Yogyakarta', shortCode: 'YOG', tone: 'copper' },
      joker: { rank: 'joker', label: 'Tiket Mudik', shortCode: 'W', tone: 'indigo' },
    },
  },
  kerjaan_rumah: {
    id: 'kerjaan_rumah',
    title: 'Kerjaan Rumah',
    tagline: 'Nyuci Piring, Ngepel, Nyapu & Bebas Piket (Wild) penuh drama bersih-bersih.',
    cards: {
      raja: { rank: 'raja', label: 'Nyuci Piring', shortCode: 'NP', tone: 'sky' },
      ratu: { rank: 'ratu', label: 'Ngepel', shortCode: 'PL', tone: 'slate' },
      as: { rank: 'as', label: 'Nyapu', shortCode: 'SP', tone: 'saffron' },
      joker: { rank: 'joker', label: 'Bebas Piket', shortCode: 'W', tone: 'joker' },
    },
  },
};

export const MEJA_DECK_LIST: MejaDeckDefinition[] = MEJA_DECK_ORDER.map(
  (id) => MEJA_DECKS[id],
);

export function sanitizeMejaDeckId(raw: unknown): MejaCardDeckId {
  if (typeof raw === 'string' && (MEJA_DECK_ORDER as string[]).includes(raw)) {
    return raw as MejaCardDeckId;
  }
  return MEJA_DEFAULT_DECK_ID;
}

export function getMejaDeckMeta(deckId?: MejaCardDeckId | null): MejaDeckDefinition {
  return MEJA_DECKS[sanitizeMejaDeckId(deckId)];
}

export function getMejaCardFace(
  deckId: MejaCardDeckId | null | undefined,
  rank: MejaCardRank,
): MejaCardFaceDefinition {
  return getMejaDeckMeta(deckId).cards[rank];
}

export function getMejaRankLabel(
  deckId: MejaCardDeckId | null | undefined,
  rank: MejaCardRank,
): string {
  return getMejaCardFace(deckId, rank).label;
}
