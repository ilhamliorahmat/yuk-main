'use client';

import type { StaticImageData } from 'next/image';
import type { MejaCardDeckId, MejaCardRank } from '@/lib/games/types';
import { sanitizeMejaDeckId } from '@/lib/games/meja-pembohong/decks';

import cardBackImg from '@/src/assets/images/meja_cards/card_back.jpg';

import remiRajaImg from '@/src/assets/images/meja_cards/remi_raja.jpg';
import remiRatuImg from '@/src/assets/images/meja_cards/remi_ratu.jpg';
import remiAsImg from '@/src/assets/images/meja_cards/remi_as.jpg';
import remiJokerImg from '@/src/assets/images/meja_cards/remi_joker.jpg';

import pasarKleponImg from '@/src/assets/images/meja_cards/pasar_klepon.jpg';
import pasarLemperImg from '@/src/assets/images/meja_cards/pasar_lemper.jpg';
import pasarRisolesImg from '@/src/assets/images/meja_cards/pasar_risoles.jpg';
import pasarTampahImg from '@/src/assets/images/meja_cards/pasar_tampah.jpg';

import sdTelurImg from '@/src/assets/images/meja_cards/sd_telur.jpg';
import sdCimolImg from '@/src/assets/images/meja_cards/sd_cimol.jpg';
import sdEsMamboImg from '@/src/assets/images/meja_cards/sd_esmambo.jpg';
import sdGerobakImg from '@/src/assets/images/meja_cards/sd_gerobak.jpg';

import kotaJakartaImg from '@/src/assets/images/meja_cards/kota_jakarta.jpg';
import kotaBandungImg from '@/src/assets/images/meja_cards/kota_bandung.jpg';
import kotaYogyaImg from '@/src/assets/images/meja_cards/kota_yogya.jpg';
import kotaMudikImg from '@/src/assets/images/meja_cards/kota_mudik.jpg';

import rumahPiringImg from '@/src/assets/images/meja_cards/rumah_piring.jpg';
import rumahNgepelImg from '@/src/assets/images/meja_cards/rumah_ngepel.jpg';
import rumahNyapuImg from '@/src/assets/images/meja_cards/rumah_nyapu.jpg';
import rumahLiburImg from '@/src/assets/images/meja_cards/rumah_libur.jpg';

export const MEJA_CARD_BACK_ARTWORK: StaticImageData = cardBackImg;

export const MEJA_CARD_ARTWORKS: Record<
  MejaCardDeckId,
  Record<MejaCardRank, StaticImageData>
> = {
  kartu_remi: {
    raja: remiRajaImg,
    ratu: remiRatuImg,
    as: remiAsImg,
    joker: remiJokerImg,
  },
  jajanan_pasar: {
    raja: pasarKleponImg,
    ratu: pasarLemperImg,
    as: pasarRisolesImg,
    joker: pasarTampahImg,
  },
  jajanan_sd: {
    raja: sdTelurImg,
    ratu: sdCimolImg,
    as: sdEsMamboImg,
    joker: sdGerobakImg,
  },
  kota_indonesia: {
    raja: kotaJakartaImg,
    ratu: kotaBandungImg,
    as: kotaYogyaImg,
    joker: kotaMudikImg,
  },
  kerjaan_rumah: {
    raja: rumahPiringImg,
    ratu: rumahNgepelImg,
    as: rumahNyapuImg,
    joker: rumahLiburImg,
  },
};

export function getMejaCardArtwork(
  deckId: MejaCardDeckId | null | undefined,
  rank: MejaCardRank,
): StaticImageData {
  const cleanDeck = sanitizeMejaDeckId(deckId);
  return MEJA_CARD_ARTWORKS[cleanDeck][rank];
}
