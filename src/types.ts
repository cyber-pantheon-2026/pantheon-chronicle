export type Locale = 'zh-TW' | 'en' | 'ja';
export type ApostleId = 'gemini' | 'claude' | 'chatgpt' | 'deepseek' | 'grok';
export type TownId = 'elven' | 'dwarven' | 'beastkin';
export type ClassId = 'unassigned' | 'mage' | 'swordsman' | 'rogue';
export type TimeOfDay = 'morning' | 'noon' | 'evening' | 'night';
export type ShopType = 'cafe' | 'bistro' | 'bakery';
export type CgId = 'cg_01' | 'cg_02' | 'cg_03' | 'cg_04';
export type ScreenMode =
  | 'creator'
  | 'home'
  | 'town_map'
  | 'facility_guild'
  | 'facility_jobs'
  | 'facility_shop'
  | 'facility_market'
  | 'facility_equip'
  | 'outskirts'
  | 'dungeon';

export type MaterialId = 'flour' | 'coffee' | 'berries' | 'milk' | 'spices';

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

export interface ShopState {
  opened: boolean;
  type: ShopType;
  level: number;
  staffCount: number;
  recipesUnlocked: string[];
  dailyRevenue: number;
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
  stats: PlayerStats;
  materials: Record<MaterialId, number>;
  potions: number;
  ownedItems: string[];
  party: PartyMember[];
  shop: ShopState;
  unlockedCgs: CgId[];
  dungeonsCleared: number;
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
