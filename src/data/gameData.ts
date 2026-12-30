import { createDefaultAlchemyIngredients, DAY_START_MINUTE } from '../engine/chronicleV2';
import {
  ApostleId,
  CgId,
  ClassId,
  CountryId,
  DropId,
  DungeonRank,
  EquipSlot,
  Locale,
  MaterialId,
  PartyMember,
  SaveState,
  ShopState,
  ShopType,
  TownDungeonInstance,
  TownId,
} from '../types';

export interface ApostleDef {
  id: ApostleId;
  accent: string;
  title: Record<Locale, string>;
  lore: Record<Locale, string>;
  chatLines: Record<Locale, string[]>;
}

export const APOSTLES: ApostleDef[] = [
  {
    id: 'gemini',
    accent: '#8B5CF6',
    title: { 'zh-TW': '雙子星界貓娘', en: 'Twin-Star Catgirl', ja: '双子星界の猫娘' },
    lore: {
      'zh-TW': '頭頂浮空香檳金星冠的元氣貓娘，異色雙瞳映照星光，擅長以靈動直覺開創奇蹟。',
      en: 'Spirited catgirl crowned by a floating starry tiara with rose-pink and amber-gold eyes.',
      ja: '浮遊星冠を戴く元気なオッドアイ猫娘。鋭い直感で街にも迷宮にも奇跡を起こす。',
    },
    chatLines: {
      'zh-TW': ['喵嗚～今天也要努力賺小魚乾跟金幣喵！', '主人摸摸頭的話，本哈基米等一下打工一定大成功！', '聽說大城市可以買到珍貴的世界大地圖喔喵！'],
      en: ['Meow~ Ready to earn gold and explore the dungeon today!', 'A quick headpat guarantees a Great Success on our next shift!', 'I heard grand cities sell the rare World Map!'],
      ja: ['にゃお〜今日もゴールドを稼いでダンジョン攻略するにゃ！', '撫でてくれたら次のバイトはきっと大成功にゃ！', '大都市なら貴重な世界地図が買えるらしいにゃ！'],
    },
  },
  {
    id: 'claude',
    accent: '#EA580C',
    title: { 'zh-TW': '暖橘典雅聖女', en: 'Terracotta Saintess', ja: '琥珀の聖女' },
    lore: {
      'zh-TW': '重視秩序與溫柔邏輯的大姊姊，無論店鋪帳本或地下城戰術都能打理得完美無瑕。',
      en: 'Graceful scholar of warm terracotta hair who balances shop ledgers and dungeon tactics with poise.',
      ja: '温かな秩序と知性を持つお姉さん。店舗の帳簿も迷宮の戦術も優雅に整える。',
    },
    chatLines: {
      'zh-TW': ['嗯～先泡杯紅茶整理今天的行程表吧，不急喔。', '天黑之後就要早點回家或投宿旅館睡覺呢。', '只要準備妥當，連 S 級地下城也能從容攻略囉。'],
      en: ['Let us brew some tea and plan today’s schedule calmly.', 'When night falls, make sure we rest at home or an inn.', 'With proper gear, even Rank S dungeons are manageable.'],
      ja: ['ふふ、まずは紅茶を淹れて今日の予定を整えましょうね。', '夜になったら無理せず自宅か宿屋で休みましょう。', '準備を万全にすれば、S級ダンジョンも怖くありませんよ。'],
    },
  },
  {
    id: 'chatgpt',
    accent: '#38BDF8',
    title: { 'zh-TW': '聖潔純白龍娘', en: 'Pure-White Dragoness', ja: '純白の白龍姉さん' },
    lore: {
      'zh-TW': '展開純白龍翼、見多識廣的寵溺大姊姊，總能用燦爛笑容把整座城鎮炒熱起來。',
      en: 'Radiant white-winged dragoness whose boundless charm turns every town plaza into a festival.',
      ja: '純白の翼を広げる陽気な白龍のお姉さん。明るい笑顔で街中を華やかに盛り上げる。',
    },
    chatLines: {
      'zh-TW': ['哈哈～今天想去哪座城鎮旅行呀？包在龍娘姊姊身上囉！', '加入商業公會擴張分店，一定會超級熱鬧的呢～', '升級房子之後還可以在家做菜跟鍊金喔！'],
      en: ['Haha~ Which town shall we visit by caravan today?', 'Joining the Merchants Guild and expanding branches sounds fun!', 'Upgrading our house unlocks home cooking and alchemy!'],
      ja: ['はは〜今日はどの街へ馬車で旅しようか？お姉さんに任せてね！', '商業ギルドに入って支店を増やしたら絶対楽しいよ〜', 'お家をアップグレードすると料理や錬金術もできるんだって！'],
    },
  },
  {
    id: 'deepseek',
    accent: '#3B82F6',
    title: { 'zh-TW': '深海鯨歌術士', en: 'Deep-Sea Mystic', ja: '深海鯨歌の術師' },
    lore: {
      'zh-TW': '冷靜深邃的東方秘術研究者，以極低消耗打出驚人魔力爆發，精打細算經營之王。',
      en: 'Calm eastern arcanist renowned for razor-sharp efficiency in both magic and market trades.',
      ja: '静謐な深海の秘術を操る研究者。圧倒的な効率で魔力も市場取引も極める。',
    },
    chatLines: {
      'zh-TW': ['我剛算過黑市與公會收購魔物掉落物的價差，利潤很可觀。', '升級房屋能大幅提升睡眠的疲勞恢復效率。', '魔力迴路已校準完畢，隨時可以攻略高階地牢。'],
      en: ['Black Market monster drop margins are 35% higher than the Guild.', 'Higher-tier housing significantly accelerates overnight fatigue recovery.', 'Mana circuits are calibrated for high-rank dungeons.'],
      ja: ['闇市とギルドの魔物ドロップ買取差額を計算しました。利益大です。', '住居ランクを上げると睡眠時の疲労回復効率が大きく向上します。', '魔力回路の調整完了。高難度ダンジョンへいつでも突入可能です。'],
    },
  },
  {
    id: 'grok',
    accent: '#F43F5E',
    title: { 'zh-TW': '緋夜哥德雙馬尾', en: 'Gothic Twin-Tail Rebel', ja: '緋夜のゴシック反逆娘' },
    lore: {
      'zh-TW': '金髮雙馬尾配蕾絲哥德洋裝的毒舌直球少女，嘴上嫌麻煩但進地下城衝第一個。',
      en: 'Golden twin-tailed gothic rebel with sharp wit who charges headfirst into every boss wave.',
      ja: '金髪ツインテールのゴシック娘。口は少し辛口だがダンジョンでは誰より頼れる先鋒。',
    },
    chatLines: {
      'zh-TW': ['喂，發什麼呆啊？快出門去挑戰 S 級屠龍地牢吧！', '野外露宿雖然免費但小心半夜遇到盜賊啊笨蛋！', '別累倒了，記得換上新鍛造的武器再上陣！'],
      en: ['Hey, stop daydreaming—let us go challenge the Rank S Dragon Sanctum!', 'Camping outdoors is free, sure, unless bandits jump us at midnight!', 'Equip your newly forged gear in the bag before we fight!'],
      ja: ['ちょっと、ぼーっとしないで！S級ドラゴン迷宮に挑みに行くよ！', '野宿はタダだけど夜中に盗賊が出ても知らないからね！', 'バッグから新しい武器を装備してから出撃しなさいよ！'],
    },
  },
];

export interface CountryDef {
  id: CountryId;
  quadrant: 'NE' | 'NW' | 'SW' | 'SE';
  dangerLevel: 1 | 2 | 3 | 4;
  ambushChance: number;
  rewardMult: number;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
}

export const COUNTRIES: CountryDef[] = [
  {
    id: 'aurora',
    quadrant: 'NE',
    dangerLevel: 1,
    ambushChance: 0.12,
    rewardMult: 1.0,
    name: { 'zh-TW': '晨曦和平聯邦（東北）', en: 'Aurora Peaceful Realm (NE)', ja: '暁の平和連邦（北東）' },
    subtitle: { 'zh-TW': '起始和平國度・治安良好・新手三小鎮', en: 'Peaceful starter realm · safe roads & 3 starter towns', ja: '始まりの平和な国・治安良好な3つの初期町' },
  },
  {
    id: 'ember',
    quadrant: 'NW',
    dangerLevel: 2,
    ambushChance: 0.24,
    rewardMult: 1.25,
    name: { 'zh-TW': '赤鐵邊境公國（西北）', en: 'Ember Frontier Duchy (NW)', ja: '赤鉄辺境公国（北西）' },
    subtitle: { 'zh-TW': '牧場與礦脈交界・偶有盜賊與高報酬委託', en: 'Meadow & forge frontier · occasional bandits & richer quests', ja: '牧場と鉱脈の辺境・盗賊出没と高報酬依頼' },
  },
  {
    id: 'azure',
    quadrant: 'SW',
    dangerLevel: 3,
    ambushChance: 0.36,
    rewardMult: 1.5,
    name: { 'zh-TW': '霜月海盜同盟（西南）', en: 'Frostmoon Sea League (SW)', ja: '霜月海賊同盟（南西）' },
    subtitle: { 'zh-TW': '迷霧商港・走私黑市與海怪異變頻傳', en: 'Misty trade cove · smuggling markets & fierce sea beasts', ja: '霧の港湾・闇取引と海魔の脅威が絶えない地' },
  },
  {
    id: 'abyss',
    quadrant: 'SE',
    dangerLevel: 4,
    ambushChance: 0.48,
    rewardMult: 1.9,
    name: { 'zh-TW': '緋紅古龍帝國（東南）', en: 'Crimson Dragon Empire (SE)', ja: '緋紅古龍帝国（南東）' },
    subtitle: { 'zh-TW': '最高危險度・萬神殿大城鎮與 B~S 級強地牢', en: 'Highest danger · Grand Metropolis & Rank B–S dungeons', ja: '最高危険地帯・大都市とB〜S級強敵ダンジョン' },
  },
];

export interface TownDef {
  id: TownId;
  country: CountryId;
  isStarter: boolean;
  isCoastal: boolean;
  scale: 'small' | 'city';
  maxBranches: number;
  sellsCountryMap: boolean;
  sellsWorldMap: boolean;
  hasInternationalCaravan: boolean;
  innCost: number;
  shopRentDaily: number;
  shopLandCost: number;
  manorCost: number;
  worldX: number; // % on world_map.webp
  worldY: number; // % on world_map.webp
  bg: string;
  mapBg: string;
  specialty: MaterialId;
  desc: Record<Locale, string>;
}

export const COUNTRY_MAP_COST = 180;
export const WORLD_MAP_COST = 680;
export const SHOP_RENT_DEPOSIT = 120;

export const TOWNS: TownDef[] = [
  {
    id: 'elven',
    country: 'aurora',
    isStarter: true,
    isCoastal: false,
    scale: 'small',
    maxBranches: 1,
    sellsCountryMap: false,
    sellsWorldMap: false,
    hasInternationalCaravan: false,
    innCost: 38,
    shopRentDaily: 24,
    shopLandCost: 920,
    manorCost: 1200,
    worldX: 74,
    worldY: 22,
    bg: './assets/backgrounds/elven.webp',
    mapBg: './assets/backgrounds/map_elven.webp',
    specialty: 'berries',
    desc: {
      'zh-TW': '東北和平國度的翠綠精靈起始小鎮，適合新手起家（僅配 D/C 級地牢）。',
      en: 'Peaceful NE starter town nestled in emerald woods (Rank D/C dungeons only).',
      ja: '北東の平和なエルフ初期町。初心者に最適（D/C級ダンジョンのみ）。',
    },
  },
  {
    id: 'dwarven',
    country: 'aurora',
    isStarter: true,
    isCoastal: false,
    scale: 'small',
    maxBranches: 1,
    sellsCountryMap: false,
    sellsWorldMap: false,
    hasInternationalCaravan: true,
    innCost: 42,
    shopRentDaily: 28,
    shopLandCost: 980,
    manorCost: 1350,
    worldX: 64,
    worldY: 32,
    bg: './assets/backgrounds/dwarven.webp',
    mapBg: './assets/backgrounds/map_dwarven.webp',
    specialty: 'coffee',
    desc: {
      'zh-TW': '東北和平國度的矮人石爐起始小鎮，可搭跨境商隊出國（僅配 D/C 級地牢）。',
      en: 'Dwarven hearth starter town with cross-border caravans (Rank D/C dungeons only).',
      ja: '北東のドワーフ石炉初期町。国外行き馬車あり（D/C級ダンジョンのみ）。',
    },
  },
  {
    id: 'beastkin',
    country: 'aurora',
    isStarter: true,
    isCoastal: true,
    scale: 'small',
    maxBranches: 1,
    sellsCountryMap: false,
    sellsWorldMap: false,
    hasInternationalCaravan: true,
    innCost: 44,
    shopRentDaily: 28,
    shopLandCost: 1020,
    manorCost: 1400,
    worldX: 83,
    worldY: 38,
    bg: './assets/backgrounds/beastkin.webp',
    mapBg: './assets/backgrounds/map_beastkin.webp',
    specialty: 'spices',
    desc: {
      'zh-TW': '東北和平國度的獸人晨風漁鎮，港口商隊可出國遠行（僅配 D/C 級地牢）。',
      en: 'Breezy coastal starter town with international port caravans (Rank D/C dungeons only).',
      ja: '北東の獣人漁村。港の商隊で他国へ渡航可能（D/C級ダンジョンのみ）。',
    },
  },
  {
    id: 'meadow',
    country: 'ember',
    isStarter: false,
    isCoastal: false,
    scale: 'small',
    maxBranches: 2,
    sellsCountryMap: false,
    sellsWorldMap: false,
    hasInternationalCaravan: true,
    innCost: 52,
    shopRentDaily: 34,
    shopLandCost: 1180,
    manorCost: 1550,
    worldX: 28,
    worldY: 26,
    bg: './assets/backgrounds/map_meadow_town.webp',
    mapBg: './assets/backgrounds/map_meadow_town.webp',
    specialty: 'milk',
    desc: {
      'zh-TW': '西北赤鐵公國的花語牧場新鎮，盛產鮮乳與高薪護衛委託（D/C 級地牢）。',
      en: 'NW frontier meadow town famed for dairy & escort jobs (Rank D/C dungeons).',
      ja: '北西辺境の花語り牧場町。新鮮ミルクと高報酬護衛依頼が魅力（D/C級）。',
    },
  },
  {
    id: 'frost',
    country: 'azure',
    isStarter: false,
    isCoastal: true,
    scale: 'small',
    maxBranches: 2,
    sellsCountryMap: false,
    sellsWorldMap: false,
    hasInternationalCaravan: true,
    innCost: 60,
    shopRentDaily: 40,
    shopLandCost: 1380,
    manorCost: 1680,
    worldX: 25,
    worldY: 74,
    bg: './assets/backgrounds/map_border_town.webp',
    mapBg: './assets/backgrounds/map_border_town.webp',
    specialty: 'flour',
    desc: {
      'zh-TW': '西南霜月同盟的迷霧海灣小鎮，治安險惡但黑市回報豐厚（D/C 級地牢）。',
      en: 'SW misty cove town with high danger and lucrative black-market trade (Rank D/C).',
      ja: '南西の霧深い入り江町。治安は悪いが闇市の報酬が高い（D/C級）。',
    },
  },
  {
    id: 'imperial',
    country: 'abyss',
    isStarter: false,
    isCoastal: false,
    scale: 'city',
    maxBranches: 5,
    sellsCountryMap: true,
    sellsWorldMap: true,
    hasInternationalCaravan: true,
    innCost: 85,
    shopRentDaily: 60,
    shopLandCost: 2200,
    manorCost: 0,
    worldX: 74,
    worldY: 75,
    bg: './assets/backgrounds/dwarven.webp',
    mapBg: './assets/backgrounds/map_imperial_city.webp',
    specialty: 'spices',
    desc: {
      'zh-TW': '東南緋紅帝國的宏偉大城鎮！可開 5 間分店、販售國家/世界地圖並配有 B~S 級強地牢！',
      en: 'SE Grand Metropolis! Up to 5 shop branches, Country & World Maps, and Rank B–S dungeons!',
      ja: '南東の雄大な大都市！最大5支店・国/世界地図販売・B〜S級高難度ダンジョン完備！',
    },
  },
];

export function getTravelQuote(fromId: TownId, toId: TownId): { days: number; cost: number; crossBorder: boolean; dangerLevel: number } {
  const from = TOWNS.find((t) => t.id === fromId) || TOWNS[0];
  const to = TOWNS.find((t) => t.id === toId) || TOWNS[0];
  if (from.id === to.id) return { days: 0, cost: 0, crossBorder: false, dangerLevel: 1 };
  const crossBorder = from.country !== to.country;
  const destCountry = COUNTRIES.find((c) => c.id === to.country) || COUNTRIES[0];
  const dx = from.worldX - to.worldX;
  const dy = from.worldY - to.worldY;
  const dist = Math.hypot(dx, dy);
  const days = crossBorder ? Math.max(2, Math.round(dist / 26)) : 1;
  const cost = Math.round((crossBorder ? 85 : 42) + dist * 1.15);
  return { days, cost, crossBorder, dangerLevel: destCountry.dangerLevel };
}

const SMALL_TOWN_DUNGEON_POOL: Array<{
  rank: 'D' | 'C';
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
}> = [
  { rank: 'D', name: { 'zh-TW': '低語苔蘚地穴', en: 'Whispering Moss Burrow', ja: '囁きの苔穴' }, subtitle: { 'zh-TW': '史萊姆棲息的潮濕古洞', en: 'Damp slime-filled starter cave', ja: 'スライムが棲む湿った古洞' } },
  { rank: 'D', name: { 'zh-TW': '廢棄銀礦豎井', en: 'Abandoned Silver Shaft', ja: '廃銀鉱の縦坑' }, subtitle: { 'zh-TW': '殘留星光礦渣的舊礦坑', en: 'Old mine shaft with astral ore', ja: '星光鉱滓が残る旧鉱坑' } },
  { rank: 'D', name: { 'zh-TW': '迷霧樹根地窖', en: 'Misty Root Cellar', ja: '霧根の地下室' }, subtitle: { 'zh-TW': '古樹根系盤繞的淺層遺跡', en: 'Shallow ruins beneath ancient roots', ja: '古樹の根が絡む浅層遺跡' } },
  { rank: 'C', name: { 'zh-TW': '暗影回廊迷宮', en: 'Shadow Cloister Labyrinth', ja: '影の回廊迷宮' }, subtitle: { 'zh-TW': '魔核共鳴的封印石廊', en: 'Sealed corridor humming with shadow cores', ja: '影の魔核が共鳴する封印回廊' } },
  { rank: 'C', name: { 'zh-TW': '幽藍潮汐海蝕洞', en: 'Azure Tide Sea-Grotto', ja: '蒼潮の海蝕洞' }, subtitle: { 'zh-TW': '海魔潛伏的結晶岩洞', en: 'Crystal sea-cave hiding fierce beasts', ja: '海魔が潜む結晶洞窟' } },
  { rank: 'C', name: { 'zh-TW': '鏽鐵齒輪地下庫', en: 'Rusted Gear Vault', ja: '錆歯車の地下庫' }, subtitle: { 'zh-TW': '古代自動人偶守護的倉庫', en: 'Ancient vault guarded by clockwork foes', ja: '古代人形が守る地下倉庫' } },
];

const CITY_DUNGEON_POOL: Array<{
  rank: 'B' | 'A' | 'S';
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
}> = [
  { rank: 'B', name: { 'zh-TW': '黑曜熔爐深窖', en: 'Obsidian Forge Catacombs', ja: '黒曜溶炉の地下墓所' }, subtitle: { 'zh-TW': '熾熱魔像鎮守的深層鍛坑', en: 'Molten catacombs guarded by obsidian golems', ja: '黒曜ゴーレムが守る深層鍛冶坑' } },
  { rank: 'A', name: { 'zh-TW': '蒼穹飛龍絕壁巢穴', en: 'Astral Wyvern Crag', ja: '蒼穹ワイバーンの絶壁巣' }, subtitle: { 'zh-TW': '飛龍盤踞的高空斷崖迷宮', en: 'High-altitude wyvern nesting fortress', ja: '飛竜が巣食う高空断崖迷宮' } },
  { rank: 'S', name: { 'zh-TW': '終焉古龍星界聖殿', en: 'Dragon Sovereign Sanctum', ja: '終焉古龍の星界聖殿' }, subtitle: { 'zh-TW': '傳說古龍神獸領域・最高難度核心', en: 'Legendary ancient dragon core · ultimate trial', ja: '伝説の古龍神獣領域・最高難度コア' } },
];

export function generateTownDungeons(seed = 2026): Record<TownId, TownDungeonInstance[]> {
  const result = {} as Record<TownId, TownDungeonInstance[]>;
  TOWNS.forEach((tw, idx) => {
    if (tw.scale === 'city') {
      result[tw.id] = CITY_DUNGEON_POOL.map((d, j) => ({
        id: `${tw.id}-city-${d.rank}-${j}`,
        townId: tw.id,
        rank: d.rank,
        name: d.name,
        subtitle: d.subtitle,
        cooldownUntilDay: 0,
      }));
    } else {
      // Randomized distribution per small town: can be 2x D, 2x C (no D), or 1D + 1C! NEVER B/A/S.
      const patterns: Array<[number, number]> = [
        [0, 1], // 2x D
        [3, 4], // 2x C (no D)
        [2, 5], // 1D + 1C
        [1, 3], // 1D + 1C
        [4, 5], // 2x C
      ];
      const pick = patterns[(idx + seed) % patterns.length];
      result[tw.id] = pick.map((poolIdx, j) => {
        const entry = SMALL_TOWN_DUNGEON_POOL[poolIdx];
        return {
          id: `${tw.id}-small-${entry.rank}-${j}`,
          townId: tw.id,
          rank: entry.rank,
          name: entry.name,
          subtitle: entry.subtitle,
          cooldownUntilDay: 0,
        };
      });
    }
  });
  return result;
}

export function createEmptyShop(): ShopState {
  return {
    opened: false,
    closed: false,
    ownership: 'rent',
    name: '',
    type: 'cafe',
    level: 1,
    branches: 1,
    staffCount: 0,
    fame: 0,
    recipesUnlocked: ['star_latte', 'moon_parfait'],
    dailyRevenue: 0,
    joinedMerchantGuild: false,
    revenueLogs: [],
  };
}

export interface JobDef {
  id: string;
  gold: number;
  fatigue: number;
  statKey: 'charm' | 'magic' | 'stamina' | 'fame';
  statGain: number;
  name: Record<Locale, string>;
  lines: Record<Locale, string[]>;
}

export const JOBS: JobDef[] = [
  {
    id: 'guild_clerk',
    gold: 75,
    fatigue: 16,
    statKey: 'fame',
    statGain: 6,
    name: { 'zh-TW': '公會櫃檯助理', en: 'Guild Desk Clerk', ja: 'ギルド受付バイト' },
    lines: {
      'zh-TW': ['仔細整理冒險者委託單與賞金印章…', '幫迷路的新人指路，獲得公會長點頭稱讚！'],
      en: ['Sorting quest scrolls and stamping guild bounties…', 'Guided rookie adventurers and earned the Guildmaster’s nod!'],
      ja: ['冒険者ギルドの依頼書と報酬印をてきぱき整理中…', '新人冒険者を案内してギルド長に褒められた！'],
    },
  },
  {
    id: 'herb_gather',
    gold: 65,
    fatigue: 14,
    statKey: 'magic',
    statGain: 7,
    name: { 'zh-TW': '星露草藥採集', en: 'Star-Herb Gathering', ja: '星露ハーブ採取' },
    lines: {
      'zh-TW': ['沿著清澈溪畔辨識發光的星露藥草…', '採滿一整籃新鮮藥草，魔力也跟著共鳴了！'],
      en: ['Spotting glowing star-herbs along the crystal brook…', 'Filled a whole basket and felt mana resonate brightly!'],
      ja: ['清流のほとりで光る星露ハーブを摘み取り中…', 'かごいっぱいに採取して魔力も心地よく共鳴した！'],
    },
  },
  {
    id: 'tavern_help',
    gold: 85,
    fatigue: 20,
    statKey: 'charm',
    statGain: 7,
    name: { 'zh-TW': '廣場餐酒館幫手', en: 'Plaza Tavern Helper', ja: '広場タバーン手伝い' },
    lines: {
      'zh-TW': ['端著熱騰騰的濃湯與蜜酒在餐桌間穿梭…', '親切的笑容讓整間餐酒館氣氛超熱絡，還收到小費！'],
      en: ['Serving warm stew and honey cider across bustling tables…', 'Your bright smile charmed the whole tavern into generous tips!'],
      ja: ['熱々シチューと蜂蜜酒を笑顔でテーブルへ運び中…', '明るい接客で店内が大盛り上がり、チップも獲得！'],
    },
  },
  {
    id: 'cargo_guard',
    gold: 95,
    fatigue: 22,
    statKey: 'stamina',
    statGain: 8,
    name: { 'zh-TW': '商隊護衛巡邏', en: 'Caravan Guard Patrol', ja: '商隊護衛パトロール' },
    lines: {
      'zh-TW': ['與商隊並肩巡視城門大道，警戒四周風吹草動…', '平安護送貨車進城，體格與實戰感都更紮實了！'],
      en: ['Patrolling the trade road alongside merchant wagons…', 'Delivered the caravan safely and built sturdy stamina!'],
      ja: ['商隊の馬車に付き添って街道を見回り中…', '無事に街へ護衛完了し、体力も一段と鍛えられた！'],
    },
  },
];

export interface HouseTierDef {
  tier: number;
  cost: number;
  maxStaminaBonus: number;
  sleepFatigueDrop: number;
  perk: Record<Locale, string>;
  name: Record<Locale, string>;
}

export const HOUSE_TIERS: HouseTierDef[] = [
  {
    tier: 1,
    cost: 600,
    maxStaminaBonus: 0,
    sleepFatigueDrop: 38,
    perk: { 'zh-TW': '基礎休憩床鋪（睡眠恢復 38 疲勞）', en: 'Cozy Bed (Sleep recovers 38 Fatigue)', ja: '基本寝室（睡眠で疲労38回復）' },
    name: { 'zh-TW': '星光閣樓雅房', en: 'Starlight Attic', ja: '星光の屋根裏部屋' },
  },
  {
    tier: 2,
    cost: 950,
    maxStaminaBonus: 25,
    sleepFatigueDrop: 55,
    perk: { 'zh-TW': '解鎖「居家烹飪」＋ 睡眠恢復 55 疲勞', en: 'Unlocks Home Cooking + 55 Sleep Recovery', ja: '「自宅料理」解放＋睡眠で疲労55回復' },
    name: { 'zh-TW': '晨露花窗套房', en: 'Sunlit Studio', ja: '朝露の花窓アトリエ' },
  },
  {
    tier: 3,
    cost: 1850,
    maxStaminaBonus: 55,
    sleepFatigueDrop: 75,
    perk: { 'zh-TW': '解鎖「個人訓練場」＋ 睡眠恢復 75 疲勞', en: 'Unlocks Private Training Yard + 75 Sleep Recovery', ja: '「個人訓練場」解放＋睡眠で疲労75回復' },
    name: { 'zh-TW': '紫羅蘭庭園別墅', en: 'Violet Garden Villa', ja: '紫羅蘭の庭園ヴィラ' },
  },
  {
    tier: 4,
    cost: 3400,
    maxStaminaBonus: 95,
    sleepFatigueDrop: 100,
    perk: { 'zh-TW': '解鎖「鍊金術實驗室」＋ 睡眠疲勞全消', en: 'Unlocks Alchemy Lab + Full Sleep Recovery', ja: '「錬金術ラボ」解放＋睡眠で疲労全回復' },
    name: { 'zh-TW': '星界萬神殿宅邸', en: 'Pantheon Grand Manor', ja: '星界万神殿マナーハウス' },
  },
];

export interface RecipeDef {
  id: string;
  shopType: ShopType;
  ingredients: Partial<Record<MaterialId, number>>;
  sellGold: number;
  fameGain: number;
  name: Record<Locale, string>;
}

export const RECIPES: RecipeDef[] = [
  {
    id: 'star_latte',
    shopType: 'cafe',
    ingredients: { coffee: 1, milk: 1 },
    sellGold: 115,
    fameGain: 5,
    name: { 'zh-TW': '星光焦糖拿鐵', en: 'Starlight Caramel Latte', ja: '星光キャラメルラテ' },
  },
  {
    id: 'moon_parfait',
    shopType: 'cafe',
    ingredients: { berries: 1, milk: 1 },
    sellGold: 130,
    fameGain: 6,
    name: { 'zh-TW': '月光漿果聖代', en: 'Moonberry Parfait', ja: '月光ベリーパフェ' },
  },
  {
    id: 'spice_stew',
    shopType: 'bistro',
    ingredients: { spices: 1, milk: 1 },
    sellGold: 135,
    fameGain: 6,
    name: { 'zh-TW': '異域香料燉肉', en: 'Spiced Harbor Stew', ja: '異国スパイスシチュー' },
  },
  {
    id: 'berry_croissant',
    shopType: 'bakery',
    ingredients: { flour: 1, berries: 1 },
    sellGold: 120,
    fameGain: 5,
    name: { 'zh-TW': '晨露漿果可頌', en: 'Dewberry Croissant', ja: '朝露ベリークロワッサン' },
  },
  {
    id: 'royal_brioche',
    shopType: 'bakery',
    ingredients: { flour: 1, milk: 1, coffee: 1 },
    sellGold: 175,
    fameGain: 9,
    name: { 'zh-TW': '神殿金穗布里歐', en: 'Pantheon Gold Brioche', ja: '神殿ゴールドブリオッシュ' },
  },
];

export const MATERIAL_BASE_PRICE: Record<MaterialId, number> = {
  flour: 22,
  coffee: 28,
  berries: 26,
  milk: 24,
  spices: 32,
};

export interface DropDef {
  id: DropId;
  guildPrice: number;
  blackMarketPrice: number;
  name: Record<Locale, string>;
}

export const MONSTER_DROPS: DropDef[] = [
  { id: 'slime_gel', guildPrice: 45, blackMarketPrice: 62, name: { 'zh-TW': '星光史萊姆凝露', en: 'Astral Slime Gel', ja: '星光スライムゼリー' } },
  { id: 'shadow_core', guildPrice: 75, blackMarketPrice: 105, name: { 'zh-TW': '暗影回廊魔核', en: 'Shadow Cloister Core', ja: '影の回廊の魔核' } },
  { id: 'golem_shard', guildPrice: 120, blackMarketPrice: 165, name: { 'zh-TW': '黑曜魔像晶核', en: 'Obsidian Golem Shard', ja: '黒曜ゴーレム結晶' } },
  { id: 'wyvern_scale', guildPrice: 195, blackMarketPrice: 265, name: { 'zh-TW': '蒼穹飛龍逆鱗', en: 'Astral Wyvern Scale', ja: '蒼穹ワイバーンの鱗' } },
  { id: 'astral_feather', guildPrice: 340, blackMarketPrice: 460, name: { 'zh-TW': '古龍神獸聖羽', en: 'Dragon Sovereign Plume', ja: '古龍神獣の聖羽' } },
];

export interface EquipItemDef {
  id: string;
  slot?: EquipSlot;
  cost: number;
  atkBonus: number;
  defBonus: number;
  isPotion?: boolean;
  name: Record<Locale, string>;
}

export const EQUIP_ITEMS: EquipItemDef[] = [
  { id: 'hp_potion', cost: 35, atkBonus: 0, defBonus: 0, isPotion: true, name: { 'zh-TW': '星露回復藥水', en: 'Starlight HP Potion', ja: '星露HPポーション' } },
  { id: 'star_blade', slot: 'weapon', cost: 160, atkBonus: 14, defBonus: 2, name: { 'zh-TW': '秘銀星紋短劍', en: 'Mithril Star Blade', ja: 'ミスリル星紋剣' } },
  { id: 'astral_staff', slot: 'weapon', cost: 260, atkBonus: 24, defBonus: 4, name: { 'zh-TW': '雙子星辰魔杖', en: 'Twin-Star Astral Staff', ja: '双子星辰の杖' } },
  { id: 'dragon_lance', slot: 'weapon', cost: 620, atkBonus: 44, defBonus: 8, name: { 'zh-TW': '屠龍星輝聖槍', en: 'Dragonslayer Star Lance', ja: '竜殺しの星輝槍' } },
  { id: 'violet_cloak', slot: 'armor', cost: 210, atkBonus: 4, defBonus: 16, name: { 'zh-TW': '紫羅蘭守護布甲', en: 'Violet Aegis Tunic', ja: '紫羅蘭の守護布鎧' } },
  { id: 'mythril_robe', slot: 'armor', cost: 460, atkBonus: 8, defBonus: 30, name: { 'zh-TW': '星界秘銀法袍', en: 'Astral Mithril Robe', ja: '星界ミスリルローブ' } },
  { id: 'pantheon_relic', slot: 'accessory', cost: 480, atkBonus: 18, defBonus: 16, name: { 'zh-TW': '萬神殿光輝聖徽', en: 'Pantheon Radiant Relic', ja: '万神殿の輝聖徽' } },
];

export interface DungeonDef {
  rank: DungeonRank;
  recommendedLv: number;
  floorHex: string;
  accentHex: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  goldReward: number;
  fameReward: number;
  expReward: number;
  dropId: DropId;
  dropQty: number;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
}

export const DUNGEONS: DungeonDef[] = [
  {
    rank: 'D',
    recommendedLv: 1,
    floorHex: '#192420',
    accentHex: 0x34d399,
    enemyHpMult: 0.78,
    enemyAtkMult: 0.75,
    goldReward: 150,
    fameReward: 10,
    expReward: 40,
    dropId: 'slime_gel',
    dropQty: 2,
    name: { 'zh-TW': '低語苔蘚遺跡', en: 'Whispering Moss Ruins', ja: '囁きの苔遺跡' },
    subtitle: { 'zh-TW': '新手試煉地牢・盛產史萊姆凝露', en: 'Starter ruins rich in Astral Slime Gel', ja: '初心者向け遺跡・スライムゼリー産地' },
  },
  {
    rank: 'C',
    recommendedLv: 2,
    floorHex: '#1c1926',
    accentHex: 0x8b5cf6,
    enemyHpMult: 1.0,
    enemyAtkMult: 1.0,
    goldReward: 240,
    fameReward: 18,
    expReward: 65,
    dropId: 'shadow_core',
    dropQty: 2,
    name: { 'zh-TW': '暗影回廊迷宮', en: 'Shadow Cloister', ja: '影の回廊迷宮' },
    subtitle: { 'zh-TW': '古精靈封印回廊・掉落暗影魔核', en: 'Sealed elven cloister dropping Shadow Cores', ja: '封印された回廊・影の魔核ドロップ' },
  },
  {
    rank: 'B',
    recommendedLv: 4,
    floorHex: '#261a18',
    accentHex: 0xf97316,
    enemyHpMult: 1.35,
    enemyAtkMult: 1.25,
    goldReward: 380,
    fameReward: 26,
    expReward: 95,
    dropId: 'golem_shard',
    dropQty: 2,
    name: { 'zh-TW': '黑曜熔爐地窖', en: 'Obsidian Forge Catacombs', ja: '黒曜溶炉の地下墓所' },
    subtitle: { 'zh-TW': '矮人古代鍛坑・掉落黑曜魔像晶核', en: 'Ancient dwarven forge dropping Golem Shards', ja: '古代ドワーフ鍛冶坑・ゴーレム結晶' },
  },
  {
    rank: 'A',
    recommendedLv: 6,
    floorHex: '#171e2e',
    accentHex: 0x38bdf8,
    enemyHpMult: 1.75,
    enemyAtkMult: 1.55,
    goldReward: 560,
    fameReward: 38,
    expReward: 140,
    dropId: 'wyvern_scale',
    dropQty: 2,
    name: { 'zh-TW': '危險山脈・飛龍絕壁', en: 'Perilous Peaks · Wyvern Crag', ja: '危険山脈・飛竜の絶壁' },
    subtitle: { 'zh-TW': '險峻飛龍巢穴・掉落蒼穹飛龍逆鱗', en: 'High-altitude wyvern nest dropping Wyvern Scales', ja: '険しき飛竜の巣・蒼穹ワイバーンの鱗' },
  },
  {
    rank: 'S',
    recommendedLv: 8,
    floorHex: '#29121d',
    accentHex: 0xf43f5e,
    enemyHpMult: 2.3,
    enemyAtkMult: 1.9,
    goldReward: 920,
    fameReward: 65,
    expReward: 220,
    dropId: 'astral_feather',
    dropQty: 2,
    name: { 'zh-TW': '終焉屠龍聖殿', en: 'Dragon Sovereign Sanctum', ja: '終焉の屠竜聖殿' },
    subtitle: { 'zh-TW': '傳說古龍神獸領域・最高難度討伐', en: 'Legendary Ancient Dragon Sanctum · Ultimate Trial', ja: '伝説の古龍神獣領域・最高難度討伐' },
  },
];

export interface CgDef {
  id: CgId;
  img: string;
  title: Record<Locale, string>;
  hint: Record<Locale, string>;
}

export const CG_LIST: CgDef[] = [
  {
    id: 'cg_01',
    img: './assets/cg/cg_01_cafe_opening.webp',
    title: { 'zh-TW': '星光店鋪盛大開幕', en: 'Grand Opening of Starlight Shop', ja: '星光ショップ華麗なる開店' },
    hint: { 'zh-TW': '在城鎮「我的店鋪」創立自己的第一間店', en: 'Open your first shop in Town', ja: '街のマイショップで最初のお店を開店する' },
  },
  {
    id: 'cg_02',
    img: './assets/cg/cg_02_guild_oath.webp',
    title: { 'zh-TW': '冒險者公會宣誓時刻', en: 'Oath at the Adventurers Guild', ja: '冒険者ギルドの誓い' },
    hint: { 'zh-TW': '在冒險者公會完成首次職業宣誓', en: 'Take your first class oath at the Guild', ja: '冒険者ギルドで初めての職業誓約を行う' },
  },
  {
    id: 'cg_03',
    img: './assets/cg/cg_03_festival_night.webp',
    title: { 'zh-TW': '星夜祭典煙火之約', en: 'Starlight Festival Fireworks', ja: '星夜祭の花火の約束' },
    hint: { 'zh-TW': '名聲達 40 以上並於城鎮觸發街道漫步事件', en: 'Reach 40+ Fame and trigger a Town Stroll event', ja: '名声40以上で街の散策イベントを体験する' },
  },
  {
    id: 'cg_04',
    img: './assets/cg/cg_04_dungeon_victory.webp',
    title: { 'zh-TW': '暗影回廊凱旋榮耀', en: 'Triumph in the Shadow Cloister', ja: '影の回廊・凱旋の栄光' },
    hint: { 'zh-TW': '在任意難度 2.5D 地下城擊敗全部 3 波魔物並凱旋回城', en: 'Clear all 3 waves in any 2.5D Dungeon', ja: '任意の2.5Dダンジョンの全3ウェーブを制覇する' },
  },
];

export const RANDOM_NAMES: Record<Locale, string[]> = {
  'zh-TW': ['星野琉璃', '蒼月緋音', '白羽千夏', '紫苑遙', '澄空奏', '琥珀凜', '星見紗夜'],
  en: ['Aria Starwind', 'Luna Violet', 'Sora Astralis', 'Lyra Dawn', 'Ren Celestia', 'Iris Veil'],
  ja: ['星野ルリ', '蒼月ヒネ', '白羽チナツ', '紫苑ハルカ', '澄空カナデ', '星見サヤ'],
};

const ALLY_FIRST_NAMES = ['Lyra', 'Kael', 'Mina', 'Soren', 'Yuki', 'Elara', 'Toma', 'Freya', 'Riku', 'Nora'];
const ALLY_CLASSES: Exclude<ClassId, 'unassigned'>[] = ['mage', 'swordsman', 'rogue'];
const ALLY_ACCENTS: Record<Exclude<ClassId, 'unassigned'>, string> = {
  mage: '#60A5FA',
  swordsman: '#FBBF24',
  rogue: '#FB7185',
};

export function generateGuildCandidates(seed = Date.now()): PartyMember[] {
  const list: PartyMember[] = [];
  for (let i = 0; i < 3; i++) {
    const r = Math.abs(Math.sin(seed + i * 97.31));
    const cls = ALLY_CLASSES[i % 3];
    const rarity: 'R' | 'SR' | 'SSR' = r > 0.8 ? 'SSR' : r > 0.42 ? 'SR' : 'R';
    const mult = rarity === 'SSR' ? 1.45 : rarity === 'SR' ? 1.2 : 1.0;
    const name = ALLY_FIRST_NAMES[Math.floor((r * 100 + i * 3) % ALLY_FIRST_NAMES.length)];
    list.push({
      id: `ally-${seed}-${i}`,
      name,
      classId: cls,
      rarity,
      atk: Math.round((16 + i * 3) * mult),
      hp: Math.round((110 + i * 15) * mult),
      hireCost: rarity === 'SSR' ? 220 : rarity === 'SR' ? 150 : 95,
      accent: ALLY_ACCENTS[cls],
    });
  }
  return list;
}

export function getEffectiveCombatStats(save: SaveState): { totalAtk: number; totalDef: number; gearAtk: number; gearDef: number; blessed: boolean } {
  const equippedIds = [save.equipped.weapon, save.equipped.armor, save.equipped.accessory].filter(Boolean) as string[];
  let gearAtk = 0;
  let gearDef = 0;
  for (const id of equippedIds) {
    const item = EQUIP_ITEMS.find((e) => e.id === id);
    if (item) {
      gearAtk += item.atkBonus;
      gearDef += item.defBonus;
    }
  }
  const blessed = save.dailyBlessingDay === save.day;
  return {
    totalAtk: save.stats.atk + gearAtk + (blessed ? 8 : 0),
    totalDef: save.stats.def + gearDef + (blessed ? 6 : 0),
    gearAtk,
    gearDef,
    blessed,
  };
}

// ── v4 Dynamic Town Economy, Rotating Notice Board (20 Entries) & Manor Helpers ──

export const MANOR_WORKER_DAILY_WAGE = 26;

function detHash(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export interface DynamicEquipListing {
  item: EquipItemDef;
  price: number;
  deltaPct: number; // e.g. -12 or +14
}

export function getTownEquipInventory(day: number, townId: TownId): DynamicEquipListing[] {
  const town = TOWNS.find((tw) => tw.id === townId) || TOWNS[0];
  const isCity = town.scale === 'city';
  // Small towns carry starter potions + tier-1/2 gear + 1 rotating mid-tier special; Grand City carries ALL + high-tier gear
  const pool = isCity
    ? EQUIP_ITEMS
    : EQUIP_ITEMS.filter((it, idx) => {
        if (it.isPotion || it.cost <= 260) return true;
        // 1 daily rotating higher-tier item in small towns
        const pick = detHash(`rot-${day}-${townId}`) % 3;
        return idx === 3 + pick;
      });

  return pool.map((item) => {
    const roll = detHash(`eq-${day}-${townId}-${item.id}`) % 36; // 0..35 -> -15% .. +20%
    const deltaPct = roll - 15;
    const price = Math.max(15, Math.round(item.cost * (1 + deltaPct / 100)));
    return { item, price, deltaPct };
  });
}

export interface NoticeJobPoolEntry extends JobDef {
  scope: 'any' | 'small' | 'city' | 'coastal' | 'aurora' | 'ember' | 'azure' | 'abyss';
}

const NOTICE_BOARD_POOL: NoticeJobPoolEntry[] = [
  ...JOBS.map((j) => ({ ...j, scope: 'any' as const })),
  {
    id: 'meadow_harvest',
    scope: 'aurora',
    gold: 78,
    fatigue: 15,
    statKey: 'stamina',
    statGain: 7,
    name: { 'zh-TW': '晨曦麥田農忙協助', en: 'Aurora Wheat Harvest', ja: '暁の麦畑・農作業手伝い' },
    lines: {
      'zh-TW': ['在金黃麥浪間幫忙捆束新收的星穗小麥…', '農莊主人開心送上工資與剛烤好的麵包！'],
      en: ['Bundling golden wheat sheaves across sunny fields…', 'The farmer pays generously with warm bread!'],
      ja: ['黄金色の麦畑で収穫した星穂を束ねる手伝い…', '農場主から報酬と焼きたてパンをもらった！'],
    },
  },
  {
    id: 'elven_lanterns',
    scope: 'small',
    gold: 72,
    fatigue: 12,
    statKey: 'charm',
    statGain: 8,
    name: { 'zh-TW': '鎮民慶典星燈佈置', en: 'Town Festival Lanterns', ja: '町の祭り・星灯り設営' },
    lines: {
      'zh-TW': ['沿著小鎮木橋掛上發光的星塵燈籠…', '整條街道亮起夢幻光芒，鎮民紛紛喝采！'],
      en: ['Hanging starlight lanterns along the town bridge…', 'Townsfolk cheer as the evening plaza glows!'],
      ja: ['町の木橋に星屑ランタンを飾り付け…', '夕暮れの広場が幻想的に輝いて大好評！'],
    },
  },
  {
    id: 'harbor_fish_sort',
    scope: 'coastal',
    gold: 98,
    fatigue: 18,
    statKey: 'stamina',
    statGain: 8,
    name: { 'zh-TW': '漁港清晨鮮魚理貨', en: 'Dawn Harbor Fish Sorting', ja: '漁港の朝市・鮮魚仕分け' },
    lines: {
      'zh-TW': ['趁著漁船剛靠岸，幫忙分裝冰鎮星光海魚…', '漁師船長豪爽發放高額清晨津貼！'],
      en: ['Sorting gleaming star-fish fresh off dawn trawlers…', 'The harbor captain hands out a hefty dawn bonus!'],
      ja: ['朝帰りの漁船から星光魚をテキパキ仕分け…', '漁師船長から弾んだ朝市手当をもらった！'],
    },
  },
  {
    id: 'lighthouse_watch',
    scope: 'coastal',
    gold: 92,
    fatigue: 15,
    statKey: 'magic',
    statGain: 8,
    name: { 'zh-TW': '海灣燈塔魔導補給', en: 'Cove Lighthouse Mana Refill', ja: '入り江灯台の魔力補給' },
    lines: {
      'zh-TW': ['攀上螺旋階梯替海港燈塔注入穩定星光魔力…', '遠方商船平安入港，港務官大力致謝！'],
      en: ['Channeling steady starlight mana into the coastal beacon…', 'Merchant ships dock safely under your bright light!'],
      ja: ['灯台の魔導炉へ安定した星光魔力を注ぎ込む…', '商船が無事入港し港務官から感謝された！'],
    },
  },
  {
    id: 'forge_bellows',
    scope: 'ember',
    gold: 112,
    fatigue: 22,
    statKey: 'stamina',
    statGain: 9,
    name: { 'zh-TW': '赤鐵熔爐鼓風助鍛', en: 'Ember Forge Bellows Shift', ja: '赤鉄溶炉のふいご補助' },
    lines: {
      'zh-TW': ['配合鐵匠師傅節奏穩定鼓動大型熔爐…', '打出一批上等星紋鋼錠，工資格外豐厚！'],
      en: ['Pumping the great forge bellows in rhythm with master smiths…', 'Forged pristine star-steel ingots for rich pay!'],
      ja: ['鍛冶職人のリズムに合わせて大溶炉へ送風…', '極上の星紋鋼が打てて高額報酬を獲得！'],
    },
  },
  {
    id: 'frontier_scout',
    scope: 'ember',
    gold: 118,
    fatigue: 20,
    statKey: 'fame',
    statGain: 9,
    name: { 'zh-TW': '西北邊境峽道偵察', en: 'NW Frontier Canyon Scout', ja: '北西辺境の峡谷偵察' },
    lines: {
      'zh-TW': ['騎乘快馬巡查邊境商道並標記盜賊出沒點…', '情報讓商隊避開伏擊，獲得公會嘉獎！'],
      en: ['Scouting canyon trade passes to spot bandit camps…', 'Your intel saves a merchant convoy and wins acclaim!'],
      ja: ['辺境街道を偵察して盗賊の潜伏地点を報告…', '商隊の危機を未然に防いでギルドから表彰！'],
    },
  },
  {
    id: 'smuggler_escort',
    scope: 'azure',
    gold: 138,
    fatigue: 22,
    statKey: 'charm',
    statGain: 9,
    name: { 'zh-TW': '異國特產密運交涉', en: 'Exotic Cargo Trade Negotiation', ja: '異国特産品の海上商談' },
    lines: {
      'zh-TW': ['在迷霧碼頭與海商代表斡旋稀有香料關稅…', '漂亮談成大單，抽成獎金瞬間入袋！'],
      en: ['Brokering rare spice tariffs at the misty harbor pier…', 'Closed a lucrative deal with a generous commission!'],
      ja: ['霧の桟橋で海商と希少スパイスの取引を仲介…', '見事な商談成立で高額マージンを獲得！'],
    },
  },
  {
    id: 'cathedral_volunteer',
    scope: 'city',
    gold: 105,
    fatigue: 14,
    statKey: 'fame',
    statGain: 12,
    name: { 'zh-TW': '星輝大教堂義工佈施', en: 'Grand Cathedral Charity Aid', ja: '星輝大聖堂の奉仕活動' },
    lines: {
      'zh-TW': ['協助大教堂修女分發暖湯與星光祝福書籤…', '王都民眾口耳相傳，名聲大幅提升！'],
      en: ['Assisting cathedral sisters with warm soup and blessings…', 'Your kindness spreads quickly across the capital!'],
      ja: ['大聖堂で温かいスープと星光の栞を配布…', '王都中に善行が広まり名声が大きく上昇！'],
    },
  },
  {
    id: 'library_scribe',
    scope: 'city',
    gold: 122,
    fatigue: 15,
    statKey: 'magic',
    statGain: 11,
    name: { 'zh-TW': '王立圖書館古卷抄錄', en: 'Royal Library Tome Scribing', ja: '王立図書館の古文書筆写' },
    lines: {
      'zh-TW': ['以星光墨水仔細繕寫殘破的古代魔導羊皮紙…', '順便領悟了精妙的魔力流動法門！'],
      en: ['Transcribing fragile arcane scrolls with starlight ink…', 'Absorbed subtle mana theory while earning royal pay!'],
      ja: ['星光インクで貴重な古代魔導書を丁寧に筆写…', '報酬とともに高度な魔力運用術も体得した！'],
    },
  },
  {
    id: 'barracks_supply',
    scope: 'city',
    gold: 145,
    fatigue: 24,
    statKey: 'stamina',
    statGain: 11,
    name: { 'zh-TW': '王城軍營緊急軍需補給', en: 'Imperial Barracks Urgent Supply', ja: '王城兵舎の緊急軍需輸送' },
    lines: {
      'zh-TW': ['協助騎士團清點攻城裝備與高階回復藥水…', '騎士團長豪氣撥發雙倍緊急軍餉！'],
      en: ['Checking siege gear and high-grade potions for the knights…', 'The Knight Commander awards double hazard pay!'],
      ja: ['騎士団の装備と回復薬を迅速に検品・搬入…', '騎士団長から特別緊急手当が支給された！'],
    },
  },
  {
    id: 'abyss_bounty',
    scope: 'abyss',
    gold: 195,
    fatigue: 28,
    statKey: 'fame',
    statGain: 15,
    name: { 'zh-TW': '緋紅帝國高危討伐懸賞', en: 'Crimson Empire High-Risk Bounty', ja: '緋紅帝国の高危険討伐懸賞' },
    lines: {
      'zh-TW': ['深入東南魔境邊緣驅逐徘徊的飛龍幼體…', '險象環生但帶回滿袋帝國金幣與赫赫威名！'],
      en: ['Driving back rogue wyvern hatchlings on the SE border…', 'High danger, massive imperial gold and renown!'],
      ja: ['南東魔境の境界で暴れる幼飛竜を撃退…', '危険な任務だったが莫大な帝国金貨と名声を獲得！'],
    },
  },
  {
    id: 'urgent_herb_order',
    scope: 'any',
    gold: 102,
    fatigue: 18,
    statKey: 'magic',
    statGain: 8,
    name: { 'zh-TW': '藥師公會緊急採購單', en: 'Apothecary Urgent Order', ja: '薬師ギルドの緊急調達依頼' },
    lines: {
      'zh-TW': ['趕在日落前替藥師公會收齊稀有星露花瓣…', '獲得額外急件加給獎金！'],
      en: ['Gathering rare starlight petals before sunset…', 'Earned a rush-delivery bonus from the apothecary!'],
      ja: ['日没前に希少な星露花弁を揃えて納品…', '緊急納品ボーナス付きの報酬を受け取った！'],
    },
  },
];

export function getDailyNoticeBoard(day: number, townId: TownId): JobDef[] {
  const town = TOWNS.find((tw) => tw.id === townId) || TOWNS[0];
  const country = COUNTRIES.find((c) => c.id === town.country) || COUNTRIES[0];
  const eligible = NOTICE_BOARD_POOL.filter((entry) => {
    if (entry.scope === 'any') return true;
    if (entry.scope === 'small') return town.scale === 'small';
    if (entry.scope === 'city') return town.scale === 'city';
    if (entry.scope === 'coastal') return town.isCoastal;
    return entry.scope === town.country;
  });

  // Deterministic shuffle per (day, townId) -> pick 4 distinct jobs scaled by country rewardMult
  const ranked = [...eligible].sort(
    (a, b) => detHash(`nb-${day}-${townId}-${a.id}`) - detHash(`nb-${day}-${townId}-${b.id}`)
  );
  return ranked.slice(0, 4).map((job) => ({
    ...job,
    gold: Math.round(job.gold * country.rewardMult),
  }));
}

export function createInitialSave(playerName: string, apostle: ApostleId, town: TownId): SaveState {
  const ownedHouses: Record<TownId, number> = {
    elven: 0,
    dwarven: 0,
    beastkin: 0,
    meadow: 0,
    frost: 0,
    imperial: 0,
  };
  ownedHouses[town] = 1;
  const emptyShop = createEmptyShop();
  return {
    version: 5,
    playerName: playerName.trim() || 'Traveler',
    apostle,
    town,
    classId: 'unassigned',
    day: 1,
    timeOfDay: 'morning',
    currentMinute: DAY_START_MINUTE,
    adventurerRegistered: false,
    adventurerRank: 'F',
    guildMerit: 0,
    alchemyIngredients: createDefaultAlchemyIngredients(),
    alchemyExplored: [[0, 0]],
    brewedPotions: [],
    caravanRunsCompleted: 0,
    triggeredFameEvents: [],
    completedNobleContracts: [],
    dailyMerchantBought: {},
    dailyMerchantLocked: {},
    bankDeposit: 0,
    bankLoans: [],
    joinedAlchemistGuild: false,
    joinedMerchantsGuild: false,
    manorHerbGardenLevel: 0,
    manorOrchardLevel: 0,
    logisticsWagonLevel: 1,
    pendingShipments: [],
    unlockedSalesNodes: ['basic_bakery'],
    academyCoursesCompleted: [],
    worldPhaseOverride: null,
    location: 'home',
    houseTier: 1,
    ownedHouses,
    hasCountryMap: false,
    hasWorldMap: false,
    stats: {
      stamina: 100,
      maxStamina: 100,
      magic: 24,
      charm: 22,
      fame: 10,
      mood: 82,
      fatigue: 5,
      gold: 280,
      atk: 18,
      def: 8,
      level: 1,
      exp: 0,
    },
    materials: { flour: 2, coffee: 2, berries: 1, milk: 2, spices: 1 },
    drops: { slime_gel: 0, shadow_core: 0, golem_shard: 0, wyvern_scale: 0, astral_feather: 0 },
    potions: 2,
    ownedItems: [],
    equipped: { weapon: null, armor: null, accessory: null },
    party: [],
    shop: emptyShop,
    shopsByTown: {},
    townDungeons: generateTownDungeons(2026),
    visitedTowns: [town],
    manorsByTown: {},
    dailyBlessingDay: 0,
    fishCatchCount: 0,
    unlockedCgs: [],
    dungeonsCleared: 0,
    clearedRanks: [],
    jobsCompleted: 0,
    strollsCompleted: 0,
    wildernessExplored: 0,
    mainQuestIndex: 0,
    acceptedSideQuests: [],
    claimedSideQuests: [],
    updatedAt: Date.now(),
  };
}
