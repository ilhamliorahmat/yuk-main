export type GameType =
  | 'spyfall'
  | 'kata_kata'
  | 'satu_frekuensi'
  | 'fakta_hari_ini'
  | 'pelukis_gadungan'
  | 'malam_siluman'
  | 'ular_tangga'
  | 'cuma_bercanda'
  | 'meja_pembohong'
  | 'bos_kaki_lima'
  | 'serikat_dagang';

export type RoomStatus = 'lobby' | 'playing' | 'voting' | 'spy_guess' | 'round_end';

export type SpyMode = 'single' | 'double' | 'random';

export interface CustomLocation {
  id: string;
  name: string;
  category: string;
  roles: string[];
}

export interface SpyfallLocation extends CustomLocation {
  packId: string;
  packLabel: string;
}

export interface CustomWordPair {
  id: string;
  citizenWord: string;
  spyWord: string;
  category: string;
}

export interface WordPairItem extends CustomWordPair {
  packId: string;
  packLabel: string;
}

export interface CustomSpectrum {
  id: string;
  leftLabel: string;
  rightLabel: string;
  category: string;
}

export interface SpectrumItem extends CustomSpectrum {
  packId: string;
  packLabel: string;
}

export type FrequencyPhase = 'clue' | 'dialing' | 'reveal';

export type FrequencyTier = 'bullseye' | 'close' | 'near' | 'miss';

export interface FrequencyGuessReveal {
  uid: string;
  displayName: string;
  avatarColor: string;
  value: number;
  points: number;
  tier: FrequencyTier;
}

export interface FrequencyState {
  phase: FrequencyPhase;
  psychicUid: string;
  psychicName: string;
  rotationIndex: number;
  leftLabel: string;
  rightLabel: string;
  category: string;
  clueText: string;
  lockedUids: string[];
  revealedTarget: number | null;
  revealedGuesses: FrequencyGuessReveal[];
  psychicBonus: number;
}

export interface CustomFactItem {
  id: string;
  prefix: string;
  twist: string;
  suffix: string;
  category: string;
}

export interface FactItem extends CustomFactItem {
  packId: string;
  packLabel: string;
}

export type FaktaPhase = 'discussion' | 'guessing' | 'reveal';

export interface FaktaState {
  phase: FaktaPhase;
  guesserUid: string;
  guesserName: string;
  rotationIndex: number;
  phaseControllerUid: string;
  phaseControllerName: string;
  pickedUid: string | null;
  pickedName: string | null;
  guesserWon: boolean | null;
  revealedFactPrefix?: string;
  revealedFactTwist?: string;
  revealedFactSuffix?: string;
  revealedCategory?: string;
  revealedTruthTellerUid?: string;
  revealedTruthTellerName?: string;
  guesserPoints?: number;
  blufferPointsEach?: number;
}

export interface CustomDrawingPrompt {
  id: string;
  category: string;
  word: string;
}

export interface DrawingPromptItem extends CustomDrawingPrompt {
  packId: string;
  packLabel: string;
}

export type LukisanPhase = 'drawing' | 'voting' | 'gadungan_guess' | 'reveal';

export interface LukisanStroke {
  strokeIndex: number;
  strokeRound: number;
  uid: string;
  displayName: string;
  color: string;
  /** Flattened integer pairs [x0, y0, x1, y1, ...] normalized to 0..1000 canvas grid */
  points: number[];
}

export interface LukisanState {
  phase: LukisanPhase;
  /** Public broad category visible to all players, Pelukis Gadungan, and Layar Panggung */
  category: string;
  totalStrokeRounds: 1 | 2;
  strokeRound: number;
  turnOrder: string[];
  turnNamesByUid: Record<string, string>;
  turnColorsByUid: Record<string, string>;
  currentTurnIndex: number;
  currentTurnUid: string;
  currentTurnName: string;
  strokes: LukisanStroke[];
  submittedVoteUids: string[];
  accusedUid: string | null;
  accusedName: string | null;
  voteTally?: Record<string, number>;
  votesByUid?: Record<string, string>;
  revealedWord?: string | null;
  gadunganUids?: string[];
  gadunganNames?: string[];
  guessedWord?: string | null;
}

export type WerewolfRoleId =
  | 'siluman'
  | 'siluman_bayangan'
  | 'penerawang'
  | 'tabib'
  | 'pemburu'
  | 'pak_rt'
  | 'tumbal'
  | 'warga';

export type WerewolfTeam = 'siluman' | 'warga' | 'netral';

export type MalamSilumanWolfCountMode = 'auto' | 1 | 2 | 3;

export interface MalamSilumanRoleToggles {
  seer: boolean;
  doctor: boolean;
  hunter: boolean;
  mayor: boolean;
  stealthWolf: boolean;
  jester: boolean;
}

export interface MalamSilumanSettings {
  wolfCountMode: MalamSilumanWolfCountMode;
  revealRoleOnDeath: boolean;
  enabledRoles: MalamSilumanRoleToggles;
}

export type MalamSilumanPhase =
  | 'night'
  | 'dawn'
  | 'day_discussion'
  | 'day_voting'
  | 'hunter_revenge'
  | 'reveal';

export interface MalamSilumanDeadPlayer {
  uid: string;
  displayName: string;
  cause: 'night_kill' | 'day_vote' | 'hunter_shot';
  dayOrNightNumber: number;
  revealedRole: WerewolfRoleId | null;
  revealedTeam: WerewolfTeam | null;
}

export interface MalamSilumanPeekRecord {
  night: number;
  targetUid: string;
  targetName: string;
  apparentTeam: 'warga' | 'siluman';
}

export interface MalamSilumanState {
  phase: MalamSilumanPhase;
  nightNumber: number;
  dayNumber: number;
  participantUids: string[];
  participantNamesByUid: Record<string, string>;
  livingUids: string[];
  deadPlayers: MalamSilumanDeadPlayer[];
  submittedNightUids: string[];
  submittedVoteUids: string[];
  lastNightSummary: string | null;
  lastDaySummary: string | null;
  lastHunterSummary: string | null;
  pendingHunterUid: string | null;
  pendingHunterName: string | null;
  hunterTrigger: 'night' | 'day' | null;
  activeDeckComposition: WerewolfRoleId[];
  revealedRolesByUid?: Record<string, WerewolfRoleId>;
  lastVoteTally?: Record<string, number>;
}

export type UlarScenarioId = 'menara_nusantara' | 'distrik_neon' | 'pasar_mistis';

export type UlarHeroClassId = 'ksatria' | 'pencuri' | 'penyihir' | 'tabib';

export type UlarItemId =
  | 'ramuan_hp'
  | 'sepatu_kilat'
  | 'jimat_anti_ular'
  | 'gulungan_tukar'
  | 'bom_ular';

export type UlarBoardMode = 'standar' | 'brutal';

export interface UlarTanggaSettings {
  scenarioId: UlarScenarioId;
  boardMode: UlarBoardMode;
  exactFinishBounce: boolean;
  classSelectionByUid: Record<string, UlarHeroClassId | 'acak'>;
}

export interface UlarHeroState {
  uid: string;
  displayName: string;
  avatarColor: string;
  heroClass: UlarHeroClassId;
  tile: number;
  hp: number;
  maxHp: number;
  gold: number;
  shielded: boolean;
  bonusSteps: number;
  skillCooldown: number;
  bagCount: number;
  koCount: number;
  monstersDefeated: number;
}

export interface UlarEncounterState {
  type: 'monster' | 'merchant';
  tile: number;
  monsterId?: string;
  monsterName?: string;
  monsterPower?: number;
  monsterDamage?: number;
  monsterRewardGold?: number;
  monsterFlavor?: string;
}

export interface UlarTanggaRollInfo {
  rollSeq: number;
  uid: string;
  displayName: string;
  dice: number;
  bonus: number;
  fromTile: number;
  toTile: number;
  summary: string;
}

export interface UlarTanggaState {
  scenarioId: UlarScenarioId;
  boardMode: UlarBoardMode;
  exactFinishBounce: boolean;
  phase: 'turn_action' | 'encounter' | 'reveal';
  turnOrder: string[];
  currentTurnIndex: number;
  currentTurnUid: string;
  currentTurnName: string;
  turnNumber: number;
  usedSkillThisTurn: boolean;
  usedItemThisTurn: boolean;
  lastRoll: UlarTanggaRollInfo | null;
  activeEncounter: UlarEncounterState | null;
  heroesByUid: Record<string, UlarHeroState>;
  eventLog: string[];
  winnerUid?: string | null;
  winnerName?: string | null;
}

export type BercandaCardPackId = 'tongkrongan' | 'kantor_kampus' | 'absurd_gelap';

export type CumaBercandaPlayMode = 'standar' | 'cepat' | 'gila';

export interface CustomBercandaPrompt {
  id: string;
  prompt: string;
}

export interface BercandaPromptCard extends CustomBercandaPrompt {
  packId: BercandaCardPackId | 'custom';
  packLabel: string;
}

export interface CustomBercandaCard {
  id: string;
  text: string;
}

export interface BercandaAnswerCard {
  id: string;
  kind: 'system' | 'diy';
  text: string;
  packId: BercandaCardPackId | 'custom' | 'diy';
  packLabel: string;
}

export type CumaBercandaPhase = 'picking' | 'voting' | 'reveal';

export type CumaBercandaVoteKind = 'standard' | 'golden' | 'skip';

export interface BercandaCompletedSentenceParts {
  before: string;
  blank: string;
  after: string;
}

export interface BercandaSentenceEntry {
  entryId: string;
  answerText: string;
  completedParts: BercandaCompletedSentenceParts;
  /** Strictly null during 'voting' so voters cannot distinguish System vs DIY cards */
  answerKind: 'system' | 'diy' | null;
  /** Populated ONLY on 'reveal' when entry belongs to Kartu Acak Sistem */
  isSystemGhost?: boolean;
  authorUid: string | null;
  authorName: string | null;
  standardVoterUids: string[];
  goldenVoterUids: string[];
  totalPoints: number;
}

export interface CumaBercandaVoteRecord {
  voterUid: string;
  voterName: string;
  targetEntryId: string | null;
  kind: CumaBercandaVoteKind;
  points: number;
}

export interface CumaBercandaSettings {
  playMode: CumaBercandaPlayMode;
  allowGoldenUpvote: boolean;
  allowSystemGhost: boolean;
}

export interface CumaBercandaState {
  phase: CumaBercandaPhase;
  playMode: CumaBercandaPlayMode;
  allowGoldenUpvote: boolean;
  allowSystemGhost: boolean;
  promptCard: BercandaPromptCard;
  participantUids: string[];
  participantNamesByUid: Record<string, string>;
  submittedUids: string[];
  mulliganUsedUids: string[];
  votedUids: string[];
  goldenUsedByUid: string[];
  entries: BercandaSentenceEntry[];
  winnerEntryIds: string[];
  votesByUid?: Record<string, CumaBercandaVoteRecord>;
}

// --- Game #9: Meja Pembohong (meja_pembohong) ---

export type MejaTableRank = 'raja' | 'ratu' | 'as';

export type MejaCardRank = MejaTableRank | 'joker';

export type MejaCardDeckId =
  | 'kartu_remi'
  | 'jajanan_pasar'
  | 'jajanan_sd'
  | 'kota_indonesia'
  | 'kerjaan_rumah';

export type MejaPembohongMode = 'silinder' | 'cepat';

export type MejaPembohongPhase = 'playing' | 'challenge_reveal' | 'reveal';

export interface MejaCard {
  id: string;
  rank: MejaCardRank;
}

export interface MejaClaimPublic {
  claimId: string;
  byUid: string;
  byName: string;
  cardCount: number;
  claimedRank: MejaTableRank;
}

export interface MejaChallengeReveal {
  challengerUid: string;
  challengerName: string;
  accusedUid: string;
  accusedName: string;
  claimedRank: MejaTableRank;
  revealedCards: MejaCard[];
  wasLie: boolean;
  loserUid: string;
  loserName: string;
  winnerUid: string;
  winnerName: string;
  chamberStep: number | null;
  hitBullet: boolean;
  eliminatedUid: string | null;
  summary: string;
}

export interface MejaPembohongSettings {
  mode: MejaPembohongMode;
  deckId?: MejaCardDeckId;
}

export interface MejaPembohongState {
  phase: MejaPembohongPhase;
  mode: MejaPembohongMode;
  deckId?: MejaCardDeckId;
  subRoundNumber: number;
  maxSubRounds: number | null;
  tableRank: MejaTableRank;
  participantUids: string[];
  participantNamesByUid: Record<string, string>;
  livingUids: string[];
  eliminatedUids: string[];
  turnOrder: string[];
  currentTurnUid: string;
  currentTurnName: string;
  handCountByUid: Record<string, number>;
  shotsTakenByUid: Record<string, number>;
  pileCardCount: number;
  lastClaim: MejaClaimPublic | null;
  lastChallenge: MejaChallengeReveal | null;
  winnerUids: string[];
  winnerNames: string[];
  eventLog: string[];
}

// --- Game #10: Bos Kaki Lima (bos_kaki_lima) ---

export type BosDiceVariant = 'pasa_1346' | 'batang_1234' | 'batang_d6';

export type BosSpecialDiceFace =
  | 'RETHROW'
  | 'NEXT_PLOT'
  | 'STOP_MOVE'
  | 'MULTIPLIER'
  | 'PLUS_3'
  | 'MINUS_3';

export type BosSaktiCardType = 'cucu_presiden' | 'tahanan_rumah';

export type BosWinCondition = 'last_standing' | 'year_cap' | 'target_wealth';

export type BosSaktiTaxMode = 'progressive' | 'fixed';

export type BosDistrictColor =
  | 'brown'
  | 'light_blue'
  | 'magenta'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'navy';

export type BosTileKind =
  | 'cfd'
  | 'stall'
  | 'transport'
  | 'nasib'
  | 'rejeki'
  | 'kena_palak'
  | 'pajak_penghasilan'
  | 'lapas'
  | 'parkir_gratis'
  | 'satpol_pp';

export type BosPawnId =
  | 'bakso'
  | 'kopi'
  | 'padang'
  | 'martabak'
  | 'jamu'
  | 'sate';

export interface BosKakiLimaSettings {
  diceVariant: BosDiceVariant;
  diceCount: 1 | 2;
  enableSpecialDice: boolean;
  saktiTaxMode: BosSaktiTaxMode;
  saktiBaseTaxPercent: number;
  winCondition: BosWinCondition;
  yearCapLimit: number;
  targetWealthAmount: number;
  pawnSelectionByUid?: Record<string, BosPawnId | 'acak'>;
}

export interface BosTileDef {
  index: number; // 0..39
  number: number; // 1..40
  name: string;
  city: string;
  kind: BosTileKind;
  district?: BosDistrictColor;
  districtLabel?: string;
  price?: number;
  baseRent?: number;
  upgradeCost?: number;
  rentsByLevel?: number[]; // [base, lv1, lv2, lv3, lv4]
  taxAmount?: number;
}

export interface BosSceneCardDef {
  id: string;
  deck: 'nasib' | 'rejeki';
  title: string;
  description: string;
  effect:
    | 'ketangkep_satpol'
    | 'masuk_lapas'
    | 'cucu_presiden'
    | 'tahanan_rumah'
    | 'cash_gain'
    | 'cash_pay_pot'
    | 'step_delta'
    | 'warp_cfd'
    | 'collect_all_players';
  amount?: number;
  steps?: number;
}

export interface BosSaktiCard {
  id: string;
  type: BosSaktiCardType;
  sourceDeck: 'nasib' | 'rejeki';
  title: string;
}

export interface BosDetentionState {
  type: 'satpol' | 'lapas';
  tileIndex: 10 | 30;
  yearsRemaining: number;
  enteredThisYear: boolean;
}

export interface BosPropertyOwnership {
  ownerUid: string;
  level: number; // 0 = Tenda, 1 = Gerobak Lampu, 2 = Warung Tenda, 3 = Ruko, 4 = Pusat Kuliner
  mortgaged: boolean;
}

export interface BosPlayerState {
  uid: string;
  displayName: string;
  avatarColor: string;
  pawnId?: BosPawnId;
  cash: number;
  position: number; // 0..39
  yearlyEarnings: number;
  satpolCount: number; // 0..3
  doubleStreak: number;
  detention: BosDetentionState | null;
  tahananRumahYears: number;
  kartuSakti: BosSaktiCard | null;
  isBankrupt: boolean;
  yearsTaken: number;
}

export interface BosRollSnapshot {
  rollId: string;
  actorUid: string;
  actorName: string;
  diceVariant: BosDiceVariant;
  diceCount: 1 | 2;
  d1: number;
  d2: number | null;
  specialFace: BosSpecialDiceFace | null;
  tahananRumahPenalty: number;
  netSteps: number;
  fromPos: number;
  toPos: number;
  pathTiles: number[];
  crossedCfd: boolean;
  cfdPaid: number;
  isTwinRaw: boolean;
  twinValid: boolean;
  grantsRethrow: boolean;
  triggersNextPlot: boolean;
  summary: string;
}

export interface BosActiveAuction {
  tileIndex: number;
  tileName: string;
  minNextBid: number;
  highestBid: number;
  highestBidderUid: string | null;
  highestBidderName: string | null;
  passedUids: string[];
  eligibleUids: string[];
}

export interface BosSaktiChoice {
  actorUid: string;
  existingCard: BosSaktiCard;
  drawnCard: BosSaktiCard;
}

export interface BosSaktiAuction {
  sellerUid: string;
  sellerName: string;
  card: BosSaktiCard;
  taxRatePercent: number;
  highestBid: number;
  highestBidderUid: string | null;
  highestBidderName: string | null;
  passedUids: string[];
  eligibleBuyerUids: string[];
}

export interface BosPendingDebt {
  debtorUid: string;
  amount: number;
  reason: string;
  creditorUid: string | null; // null => Bank / Dana Patungan
  goesToPatungan: boolean;
  postAction: 'end_turn' | 'next_plot' | 'rethrow' | 'exit_detention';
}

export interface BosPendingTilePrompt {
  tileIndex: number;
  kind: 'buy_or_auction';
  price: number;
}

export interface BosPendingTrade {
  tradeId: string;
  proposerUid: string;
  proposerName: string;
  targetUid: string;
  targetName: string;
  offeredCash: number;
  offeredTileIndices: number[];
  requestedCash: number;
  requestedTileIndices: number[];
  createdAtMs: number;
}

export type BosPhase =
  | 'ROLL'
  | 'LANDED_DECISION'
  | 'PROPERTY_AUCTION'
  | 'DETENTION_CHOICE'
  | 'SAKTI_CHOICE'
  | 'SAKTI_AUCTION'
  | 'BANKRUPTCY_RECOVERY'
  | 'GAME_OVER';

export interface BosKakiLimaState {
  phase: BosPhase;
  settings: BosKakiLimaSettings;
  currentYear: number;
  turnOrder: string[];
  currentTurnIndex: number;
  currentTurnUid: string;
  currentTurnName: string;
  potDanaPatungan: number;
  saktiAuctionCount: number;
  pendingRethrow: boolean;
  pendingNextPlotAfterResolve: boolean;
  canEndTurnAfterActions: boolean;
  playersByUid: Record<string, BosPlayerState>;
  ownersByTile: Record<string, BosPropertyOwnership>;
  nasibDeckIds: string[];
  rejekiDeckIds: string[];
  lastRoll: BosRollSnapshot | null;
  lastDrawnCard: BosSceneCardDef | null;
  pendingTilePrompt: BosPendingTilePrompt | null;
  activeAuction: BosActiveAuction | null;
  pendingSaktiChoice: BosSaktiChoice | null;
  activeSaktiAuction: BosSaktiAuction | null;
  pendingDebt: BosPendingDebt | null;
  pendingTrade?: BosPendingTrade | null;
  winnerUids: string[];
  winnerNames: string[];
  winReason: string | null;
  eventLog: string[];
}

// --- Game #11: Serikat Dagang (serikat_dagang) ---

export type SerikatResourceId = 'kayu' | 'batu' | 'rempah' | 'padi' | 'emas';

export type SerikatTerrainId = SerikatResourceId | 'selat_perompak';

export type SerikatBoardSize = 'auto' | 'standar' | 'raya';

export type SerikatSetupMode = 'draft' | 'cepat';

export type SerikatDevCardType =
  | 'kawal_armada'
  | 'piagam_kejayaan'
  | 'bangun_jalan'
  | 'panen_melimpah'
  | 'monopoli';

export type SerikatPhase =
  | 'SETUP_PLACE_SETTLEMENT'
  | 'SETUP_PLACE_ROAD'
  | 'ROLL'
  | 'DISCARD_WAIT'
  | 'MOVE_PIRATE'
  | 'MAIN_ACTIONS'
  | 'GAME_OVER';

export interface SerikatDagangSettings {
  boardSize: SerikatBoardSize;
  targetVp: 8 | 10 | 12;
  setupMode: SerikatSetupMode;
  friendlyPirate: boolean;
}

export interface SerikatHexTile {
  index: number;
  q: number;
  r: number;
  terrain: SerikatTerrainId;
  token: number | null;
  vertexIds: number[];
  edgeIds: number[];
}

export interface SerikatVertexDef {
  id: number;
  vx: number;
  vy: number;
  hexIndices: number[];
  adjacentVertexIds: number[];
  adjacentEdgeIds: number[];
  harborKind: 'none' | 'umum_3_1' | SerikatResourceId;
}

export interface SerikatEdgeDef {
  id: number;
  vA: number;
  vB: number;
  hexIndices: number[];
}

export interface SerikatBuildingSlot {
  ownerUid: string;
  kind: 'kampung' | 'benteng';
}

export interface SerikatDevCard {
  id: string;
  type: SerikatDevCardType;
  boughtTurn: number;
}

export type SerikatResourceBundle = Record<SerikatResourceId, number>;

export interface SerikatPlayerState {
  uid: string;
  displayName: string;
  avatarColor: string;
  resources: SerikatResourceBundle;
  kampungCount: number;
  bentengCount: number;
  jalurCount: number;
  knightsPlayed: number;
  devCardCount: number;
  secretVpCount: number;
  visibleVp: number;
  longestRouteLength: number;
  hasLongestRoute: boolean;
  hasLargestFleet: boolean;
}

export interface SerikatRollInfo {
  rollSeq: number;
  actorUid: string;
  actorName: string;
  d1: number;
  d2: number;
  sum: number;
  harvestedByUid: Record<string, Partial<SerikatResourceBundle>>;
  summary: string;
}

export interface SerikatPendingTrade {
  tradeId: string;
  proposerUid: string;
  proposerName: string;
  targetUid: string | null; // null => open offer to any other active player
  offer: SerikatResourceBundle;
  request: SerikatResourceBundle;
  declinedByUids: string[];
  createdAtMs: number;
}

export interface SerikatDagangState {
  phase: SerikatPhase;
  activeBoardSize: 'standar' | 'raya';
  settings: SerikatDagangSettings;
  turnOrder: string[];
  currentTurnIndex: number;
  currentTurnUid: string;
  currentTurnName: string;
  turnNumber: number;
  setupOrder: string[];
  setupStepIndex: number;
  setupLastVertexByUid: Record<string, number>;
  setupSettlementRoundByUid: Record<string, number>;
  pirateHexIndex: number;
  hexes: SerikatHexTile[];
  ownersByVertex: Record<string, SerikatBuildingSlot>;
  ownersByEdge: Record<string, string>;
  playersByUid: Record<string, SerikatPlayerState>;
  pendingDiscardUids: string[];
  devDeckRemaining: number;
  devCardPlayedThisTurn: boolean;
  freeRoadsRemaining: number;
  longestRouteUid: string | null;
  largestFleetUid: string | null;
  pirateReturnPhase?: 'ROLL' | 'MAIN_ACTIONS';
  pendingTrade: SerikatPendingTrade | null;
  lastRoll: SerikatRollInfo | null;
  actionSeq: number;
  winnerUids: string[];
  winnerNames: string[];
  revealedSecretVpByUid?: Record<string, number>;
  eventLog: string[];
}

export interface EliminationEntry {
  uid: string;
  displayName: string;
  wasSpy: boolean;
  eliminatedAtMs: number;
}

export interface VoteState {
  initiatorUid: string;
  initiatorName: string;
  targetUid: string;
  targetName: string;
  startedAtMs: number;
  votes: Record<string, 'yes' | 'no'>;
}

export interface PendingSpyGuess {
  spyUid: string;
  spyName: string;
  guessedLocation: string;
  submittedAtMs: number;
}

export interface RoundResult {
  roundNumber: number;
  winnerTeam:
    | 'warga'
    | 'mata_mata'
    | 'penebak'
    | 'bluffer'
    | 'frekuensi'
    | 'pelukis'
    | 'gadungan'
    | 'siluman'
    | 'tumbal'
    | 'petualang'
    | 'komikus'
    | 'pembohong'
    | 'bos_kaki_lima'
    | 'serikat_dagang';
  reason: string;
  locationName: string;
  guessedLocation: string | null;
  citizenWord?: string;
  spyWord?: string;
  guessedWord?: string | null;
  drawingCategory?: string;
  drawingWord?: string;
  spyUids: string[];
  spyNames: string[];
  resolvedAtMs: number;
  scoresApplied?: boolean;
}

export interface ServerRoundStateDoc {
  roundId: string;
  roundNumber: number;
  locationName: string;
  citizenWord?: string;
  spyWord?: string;
  spyUids: string[];
  spyNames: string[];
  // Satu Frekuensi secret target (0..100)
  targetValue?: number;
  // Fakta Hari Ini secret fact & assigned truth-teller
  factPrefix?: string;
  factTwist?: string;
  factSuffix?: string;
  factCategory?: string;
  truthTellerUid?: string;
  truthTellerName?: string;
  // Pelukis Gadungan secret drawing word & broad category
  drawingCategory?: string;
  drawingWord?: string;
  // Malam Siluman authoritative secret role assignments & doctor cooldown
  wolfRolesByUid?: Record<string, WerewolfRoleId>;
  wolfNamesByUid?: Record<string, string>;
  lastProtectedByDoctor?: string | null;
  // Cuma Bercanda authoritative decks, private hands & hidden sentence authorship
  bercandaHandsByUid?: Record<string, BercandaAnswerCard[]>;
  bercandaPromptDeckIds?: string[];
  bercandaWordDeckIds?: string[];
  bercandaEntriesMeta?: Record<
    string,
    { entryId: string; authorUid: string; authorName: string; answerCard: BercandaAnswerCard }
  >;
  // Meja Pembohong authoritative private hands, hidden claim cards & 1/6 chamber bullet slots
  mejaHandsByUid?: Record<string, MejaCard[]>;
  mejaPendingClaimCards?: MejaCard[];
  mejaTrapSlotByUid?: Record<string, number>;
  // Serikat Dagang authoritative private Kartu Niaga deck & hands
  serikatDevDeck?: SerikatDevCardType[];
  serikatHandsByUid?: Record<string, SerikatDevCard[]>;
  createdAtMs: number;
}

export type SuitPick = 'batu' | 'gunting' | 'kertas';

export interface SuitClashRecord {
  clashNumber: number;
  picksByUid: Record<string, SuitPick>;
  winnerUids: string[];
  isDraw: boolean;
}

export interface SuitDuelState {
  duelId: string;
  status: 'picking' | 'clash_reveal' | 'finished';
  duelistUids: string[];
  duelistNames: Record<string, string>;
  clashNumber: number;
  targetWins: number;
  winsByUid: Record<string, number>;
  submittedUids: string[];
  lastClash: SuitClashRecord | null;
  history: SuitClashRecord[];
  championUids: string[];
}

export interface CompletedGameRecord {
  matchIndex: number;
  gameType: GameType;
  roundsPlayed: number;
  scoresByUid: Record<string, number>;
  playerNamesByUid: Record<string, string>;
  winnerUids: string[];
  winnerNames: string[];
  finishedAtMs: number;
}

export interface SessionPlayerStanding {
  uid: string;
  displayName: string;
  avatarColor: string;
  gamesWon: number;
  overallXp: number;
  wonGameTypes: GameType[];
}

export interface SessionRecapDoc {
  recapId: string;
  generatedAtMs: number;
  completedGames: CompletedGameRecord[];
  standings: SessionPlayerStanding[];
  mvpUids: string[];
  mvpNames: string[];
  resolvedBy: 'games_won' | 'overall_xp' | 'suit_duel' | 'none';
  tiebreakerDuel: SuitDuelState | null;
}

export interface RoomDoc {
  id: string;
  code: string;
  gameType: GameType;
  hostUid: string;
  status: RoomStatus;
  roundNumber: number;
  currentMatchRounds?: number;
  currentRoundId: string;
  roundDurationSec: number;
  roundEndsAtMs: number;
  firstSpeakerUid: string;
  spyMode: SpyMode;
  enabledPacks: string[];
  selectedLocationNames: string[];
  customLocations: CustomLocation[];
  customWordPairs?: CustomWordPair[];
  customSpectrums?: CustomSpectrum[];
  customFacts?: CustomFactItem[];
  customDrawingPrompts?: CustomDrawingPrompt[];
  customBercandaCards?: CustomBercandaCard[];
  customBercandaPrompts?: CustomBercandaPrompt[];
  pelukisStrokeRounds?: 1 | 2;
  malamSilumanSettings?: MalamSilumanSettings | null;
  ularTanggaSettings?: UlarTanggaSettings | null;
  cumaBercandaSettings?: CumaBercandaSettings | null;
  mejaPembohongSettings?: MejaPembohongSettings | null;
  bosKakiLimaSettings?: BosKakiLimaSettings | null;
  serikatDagangSettings?: SerikatDagangSettings | null;
  eliminatedUids?: string[];
  eliminationLog?: EliminationEntry[];
  frequencyState?: FrequencyState | null;
  faktaState?: FaktaState | null;
  lukisanState?: LukisanState | null;
  malamSilumanState?: MalamSilumanState | null;
  ularTanggaState?: UlarTanggaState | null;
  cumaBercandaState?: CumaBercandaState | null;
  mejaPembohongState?: MejaPembohongState | null;
  bosKakiLimaState?: BosKakiLimaState | null;
  serikatDagangState?: SerikatDagangState | null;
  activeVote: VoteState | null;
  pendingSpyGuess: PendingSpyGuess | null;
  lastRoundResult: RoundResult | null;
  completedGames?: CompletedGameRecord[];
  activeRecap?: SessionRecapDoc | null;
  lastEmptyAtMs?: number | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomPlayerDoc {
  uid: string;
  roomId: string;
  displayName: string;
  avatarColor: string;
  isHost: boolean;
  score: number;
  isReady: boolean;
  controllerUid?: string;
  isNumpang?: boolean;
  isBrb?: boolean;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

/**
 * Isolated per-player secret document.
 * - Game #1 (`spyfall`): `isSpy`, `locationName`, `roleName`.
 * - Game #2 (`kata_kata`): strictly omits `isSpy`, only `secretWord`.
 * - Game #3 (`satu_frekuensi`): `isPsychic`, plus `targetValue` ONLY for the Psychic.
 * - Game #4 (`fakta_hari_ini`): `isGuesser`; for Bluffers ONLY (`isGuesser === false`),
 *   includes `isTruthTeller`, `truthTellerUid`, `truthTellerName`, and fact parts.
 *   For the Guesser (`isGuesser === true`), strictly omits ALL fact and truth-teller fields!
 * - Game #5 (`pelukis_gadungan`): `isGadungan`, `drawingCategory`, `playerInkColor`;
 *   `drawingWord` is populated ONLY for Pelukis Asli (`drawingWord: null` for Pelukis Gadungan).
 */
export interface PlayerSecretDoc {
  uid: string;
  roundId: string;
  gameType: GameType;
  isSpy?: boolean;
  locationName?: string | null;
  roleName?: string;
  secretWord?: string;
  isPsychic?: boolean;
  targetValue?: number;
  isGuesser?: boolean;
  isTruthTeller?: boolean;
  truthTellerUid?: string;
  truthTellerName?: string;
  factPrefix?: string;
  factTwist?: string;
  factSuffix?: string;
  factCategory?: string;
  isGadungan?: boolean;
  drawingCategory?: string;
  drawingWord?: string | null;
  playerInkColor?: string;
  wolfRole?: WerewolfRoleId;
  wolfTeam?: WerewolfTeam;
  fellowWolves?: Array<{ uid: string; displayName: string; role: WerewolfRoleId }>;
  peekHistory?: MalamSilumanPeekRecord[];
  lastProtectedUid?: string | null;
  ularHeroClass?: UlarHeroClassId;
  ularBag?: UlarItemId[];
  bercandaHand?: BercandaAnswerCard[];
  bercandaOwnedEntryId?: string | null;
  bercandaSubmittedCardId?: string | null;
  mejaHand?: MejaCard[];
  serikatHand?: SerikatDevCard[];
  createdAt?: unknown;
}

export interface PlayerSubmissionDoc {
  uid: string;
  roundId: string;
  gameType: GameType | 'suit_duel';
  guessValue?: number;
  suitPick?: SuitPick;
  votedUid?: string;
  nightNumber?: number;
  nightTargetUid?: string;
  dayNumber?: number;
  updatedAt?: unknown;
}

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  avatarColor: string;
  isAnonymous: boolean;
  gamesPlayed: number;
  wins: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  type: 'chat' | 'system';
  createdAt: number;
}

export interface PresenceEntry {
  uid: string;
  online: boolean;
  displayName: string;
  lastSeen: number;
  isStage?: boolean;
}

export type GameCategoryId = 'deduksi_sosial' | 'permainan_papan' | 'kartu_santai';

export interface GameCategoryMeta {
  id: GameCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface PartyGameDefinition {
  id: GameType;
  number: number;
  category: GameCategoryId;
  title: string;
  subtitle: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  durationLabel: string;
  available: boolean;
  rulesSummary: string[];
  behindTheGame?: {
    title: string;
    lead: string;
    points: string[];
  };
}

export type RoomActionName =
  | 'addNumpangPlayer'
  | 'removeNumpangPlayer'
  | 'togglePlayerBrb'
  | 'togglePlayerReady'
  | 'leaveRoom'
  | 'updateSpyfallSettings'
  | 'updateKataKataSettings'
  | 'updateSatuFrekuensiSettings'
  | 'updateFaktaHariIniSettings'
  | 'updatePelukisSettings'
  | 'startSpyfallRound'
  | 'initiateAccusationVote'
  | 'castAccusationVote'
  | 'cancelActiveVoteOrSpyGuess'
  | 'submitSpyLocationGuess'
  | 'resolveRoundTimeout'
  | 'returnRoomToLobby'
  | 'startKataKataRound'
  | 'initiateKataKataVote'
  | 'castKataKataVote'
  | 'cancelKataKataVote'
  | 'submitKataKataLastChanceGuess'
  | 'resolveKataKataTimeout'
  | 'returnKataKataToLobby'
  | 'startSatuFrekuensiRound'
  | 'submitSatuFrekuensiClue'
  | 'submitSatuFrekuensiGuess'
  | 'advanceSatuFrekuensiPhase'
  | 'returnSatuFrekuensiToLobby'
  | 'startFaktaHariIniRound'
  | 'advanceFaktaHariIniPhase'
  | 'submitFaktaHariIniGuess'
  | 'returnFaktaHariIniToLobby'
  | 'startPelukisRound'
  | 'submitPelukisStroke'
  | 'skipPelukisTurn'
  | 'castPelukisVote'
  | 'resolvePelukisVote'
  | 'submitPelukisGuess'
  | 'returnPelukisToLobby'
  | 'updateMalamSilumanSettings'
  | 'startMalamSilumanRound'
  | 'submitMalamSilumanNightAction'
  | 'resolveMalamSilumanNight'
  | 'advanceMalamSilumanDayPhase'
  | 'castMalamSilumanVote'
  | 'resolveMalamSilumanVote'
  | 'submitMalamSilumanHunterShot'
  | 'returnMalamSilumanToLobby'
  | 'updateUlarTanggaSettings'
  | 'selectUlarTanggaClass'
  | 'startUlarTanggaRound'
  | 'useUlarTanggaSkill'
  | 'useUlarTanggaItem'
  | 'rollUlarTanggaDice'
  | 'resolveUlarTanggaEncounter'
  | 'returnUlarTanggaToLobby'
  | 'updateCumaBercandaSettings'
  | 'startCumaBercandaRound'
  | 'mulliganCumaBercandaHand'
  | 'submitCumaBercandaCard'
  | 'advanceCumaBercandaToVoting'
  | 'castCumaBercandaUpvote'
  | 'revealCumaBercandaRound'
  | 'returnCumaBercandaToLobby'
  | 'updateMejaPembohongSettings'
  | 'startMejaPembohongRound'
  | 'playMejaPembohongCards'
  | 'callMejaPembohongLiar'
  | 'nextMejaPembohongSubRound'
  | 'returnMejaPembohongToLobby'
  | 'updateBosKakiLimaSettings'
  | 'selectBosKakiLimaPawn'
  | 'startBosKakiLimaRound'
  | 'rollBosKakiLimaDice'
  | 'decideBosKakiLimaTile'
  | 'submitBosKakiLimaAuctionBid'
  | 'resolveBosKakiLimaDetention'
  | 'chooseBosKakiLimaSakti'
  | 'submitBosKakiLimaSaktiBid'
  | 'manageBosKakiLimaProperty'
  | 'proposeBosTrade'
  | 'respondBosTrade'
  | 'returnBosKakiLimaToLobby'
  | 'updateSerikatDagangSettings'
  | 'startSerikatDagangRound'
  | 'placeSerikatInitial'
  | 'rollSerikatDice'
  | 'discardSerikatResources'
  | 'moveSerikatPirate'
  | 'buildSerikatStructure'
  | 'tradeSerikatBank'
  | 'proposeSerikatTrade'
  | 'respondSerikatTrade'
  | 'buySerikatCard'
  | 'playSerikatCard'
  | 'endSerikatTurn'
  | 'returnSerikatDagangToLobby'
  | 'switchRoomGameType'
  | 'openSessionRecap'
  | 'closeSessionRecap'
  | 'submitSuitDuelPick'
  | 'advanceSuitDuelClash';

