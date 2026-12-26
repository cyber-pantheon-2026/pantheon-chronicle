export type Locale = 'zh-TW' | 'en' | 'ja';
export type ApostleId = 'gemini' | 'claude' | 'chatgpt' | 'deepseek' | 'grok';
export type CountryId = 'aurora' | 'ember' | 'azure' | 'abyss';
export type TownId = 'elven' | 'dwarven' | 'beastkin' | 'meadow' | 'frost' | 'imperial';
export type ClassId = 'unassigned' | 'mage' | 'swordsman' | 'rogue';
export type TimeOfDay = 'morning' | 'noon' | 'evening' | 'night';
export type ShopType = 'cafe' | 'bistro' | 'bakery';
export type ShopOwnership = 'rent' | 'owned';
export type CgId = 'cg_01' | 'cg_02' | 'cg_03' | 'cg_04';
export type DungeonRank = 'D' | 'C' | 'B' | 'A' | 'S';
export type EquipSlot = 'weapon' | 'armor' | 'accessory';

export type ScreenMode =
  | 'creator'
  | 'home'
  | 'town_map'
  | 'facility_guild'
  | 'facility_jobs'
  | 'facility_shop'
  | 'facility_market'
  | 'facility_equip'
  | 'facility_cathedral'
  | 'facility_library'
  | 'facility_portal'
  | 'facility_barracks'
  | 'facility_fishing'
  | 'facility_manor'
  | 'facility_general'
  | 'facility_blackmarket'
  | 'outskirts'
  | 'dungeon';

export type MaterialId = 'flour' | 'coffee' | 'berries' | 'milk' | 'spices';
export type DropId = 'slime_gel' | 'shadow_core' | 'golem_shard' | 'wyvern_scale' | 'astral_feather';

export interface PlayerStats {
  stamina: number;
  maxStamina: number;
  magic: number;
  charm: number;
  fame: number;
  mood: number;
  fatigue: number;
  gold: number;
  atk: number;
  def: number;
  level: number;
  exp: number;
}

export interface PartyMember {
  id: string;
  name: string;
  classId: Exclude<ClassId, 'unassigned'>;
  rarity: 'R' | 'SR' | 'SSR';
  atk: number;
  hp: number;
  hireCost: number;
  accent: string;
}

export interface ShopRevenueLog {
  day: number;
  townId?: TownId;
  revenue: number;
  cost: number;
  profit: number;
  note: string;
}

export interface ShopState {
  opened: boolean;
  closed: boolean;
  ownership: ShopOwnership;
  name: string;
  type: ShopType;
  level: number;
  branches: number;
  staffCount: number;
  fame: number;
  recipesUnlocked: string[];
  dailyRevenue: number;
  joinedMerchantGuild: boolean;
  revenueLogs: ShopRevenueLog[];
}

export interface TownDungeonInstance {
  id: string;
  townId: TownId;
  rank: DungeonRank;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  cooldownUntilDay: number;
}

export interface ManorState {
  owned: boolean;
  crop: MaterialId;
  workers: number;
}

export interface EquippedGear {
  weapon: string | null;
  armor: string | null;
  accessory: string | null;
}

export interface SaveState {
  version: number;
  playerName: string;
  apostle: ApostleId;
  town: TownId;
  classId: ClassId;
  day: number;
  timeOfDay: TimeOfDay;
  location: 'home' | 'town_map' | 'outskirts';
  houseTier: number;
  ownedHouses: Record<TownId, number>;
  hasCountryMap: boolean;
  hasWorldMap: boolean;
  stats: PlayerStats;
  materials: Record<MaterialId, number>;
  drops: Record<DropId, number>;
  potions: number;
  ownedItems: string[];
  equipped: EquippedGear;
  party: PartyMember[];
  /** Legacy/active mirror kept in sync with shopsByTown[town] for backwards compatibility */
  shop: ShopState;
  /** Localized per-town shop records (cannot manually work remote towns' shops!) */
  shopsByTown: Partial<Record<TownId, ShopState>>;
  /** Per-town randomized named dungeons with independent 5-day core cooldowns */
  townDungeons: Record<TownId, TownDungeonInstance[]>;
  /** Towns visited by player (unlocks Astral Portal instant warp) */
  visitedTowns: TownId[];
  /** Per-town suburban farming manors (small towns only) */
  manorsByTown: Partial<Record<TownId, ManorState>>;
  /** Day number when Cathedral combat blessing (+8 ATK / +6 DEF) was granted */
  dailyBlessingDay: number;
  /** Total coastal catches landed */
  fishCatchCount: number;
  unlockedCgs: CgId[];
  dungeonsCleared: number;
  clearedRanks: DungeonRank[];
  jobsCompleted: number;
  strollsCompleted: number;
  wildernessExplored: number;
  mainQuestIndex: number;
  acceptedSideQuests: string[];
  claimedSideQuests: string[];
  updatedAt: number;
}

export interface ActivityTheaterResult {
  title: string;
  subtitle: string;
  lines: string[];
  isGreatSuccess: boolean;
  deltas: { label: string; value: string; positive: boolean }[];
  unlockedCg?: CgId;
}

export const TIME_ORDER: TimeOfDay[] = ['morning', 'noon', 'evening', 'night'];
