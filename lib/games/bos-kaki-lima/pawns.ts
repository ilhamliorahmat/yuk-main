import type { BosPawnId } from '../types';

export interface BosPawnDef {
  id: BosPawnId;
  name: string;
  tagline: string;
  accentFallback: string;
}

export const BOS_PAWN_ORDER: BosPawnId[] = [
  'bakso',
  'kopi',
  'padang',
  'martabak',
  'jamu',
  'sate',
];

export const BOS_PAWNS: Record<BosPawnId, BosPawnDef> = {
  bakso: {
    id: 'bakso',
    name: 'Abang Bakso',
    tagline: 'Mangkok panas & centong legendaris',
    accentFallback: '#EF4444',
  },
  kopi: {
    id: 'kopi',
    name: 'Bos Kopi',
    tagline: 'Kopi keliling racikan kekinian',
    accentFallback: '#06B6D4',
  },
  padang: {
    id: 'padang',
    name: 'Ibu Padang',
    tagline: 'Tumpukan piring gulai anti goyah',
    accentFallback: '#F59E0B',
  },
  martabak: {
    id: 'martabak',
    name: 'Juragan Martabak',
    tagline: 'Loyang tebal topping melimpah',
    accentFallback: '#A855F7',
  },
  jamu: {
    id: 'jamu',
    name: 'Mbak Jamu',
    tagline: 'Bakul gendong warisan Nusantara',
    accentFallback: '#10B981',
  },
  sate: {
    id: 'sate',
    name: 'Bang Sate',
    tagline: 'Kipas bambu & bumbu kacang sakti',
    accentFallback: '#EC4899',
  },
};

export function isValidBosPawnId(raw: unknown): raw is BosPawnId {
  return typeof raw === 'string' && BOS_PAWN_ORDER.includes(raw as BosPawnId);
}

export function resolveBosPawnId(
  selected: BosPawnId | 'acak' | undefined,
  seatIndex: number,
  rng?: () => number,
): BosPawnId {
  if (selected && selected !== 'acak' && isValidBosPawnId(selected)) {
    return selected;
  }
  if (rng) {
    return BOS_PAWN_ORDER[Math.floor(rng() * BOS_PAWN_ORDER.length) % BOS_PAWN_ORDER.length];
  }
  return BOS_PAWN_ORDER[((seatIndex % BOS_PAWN_ORDER.length) + BOS_PAWN_ORDER.length) % BOS_PAWN_ORDER.length];
}
