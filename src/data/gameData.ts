import { ApostleId, CgId, ClassId, Locale, MaterialId, PartyMember, SaveState, ShopType, TownId } from '../types';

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
      'zh-TW': ['喵嗚～今天也要努力賺小魚乾跟金幣喵！', '主人摸摸頭的話，本哈基米等一下打工一定大成功！', '聽說精靈林都的星光咖啡豆今天大特價喔喵！'],
      en: ['Meow~ Ready to earn gold and explore the dungeon today!', 'A quick headpat guarantees a Great Success on our next shift!', 'I heard the market has fresh starlight coffee beans today!'],
      ja: ['にゃお〜今日もゴールドを稼いでダンジョン攻略するにゃ！', '撫でてくれたら次のバイトはきっと大成功にゃ！', '中央マーケットに星光コーヒー豆が入荷したらしいにゃ！'],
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
      'zh-TW': ['嗯～先泡杯紅茶整理今天的行程表吧，不急喔。', '疲勞累積太高的話，記得先休息再出門呢。', '只要準備妥當，地下城的魔物也一點都不可怕囉。'],
      en: ['Let us brew some tea and plan today’s schedule calmly.', 'Remember to rest before fatigue builds up too high.', 'With proper preparation, even the deepest dungeon is manageable.'],
      ja: ['ふふ、まずは紅茶を淹れて今日の予定を整えましょうね。', '疲れが溜まったら無理せず休憩してくださいね。', '準備を万全にすれば、ダンジョンも怖くありませんよ。'],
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
      'zh-TW': ['哈哈～今天想去哪裡玩呀？包在龍娘姊姊身上囉！', '開一間大家都能笑著聊天的星光咖啡館，一定超棒的呢～', '欸嘿，剛才好像把食譜記錯了一點點，再試一次就好囉！'],
      en: ['Haha~ Where shall we adventure today? Leave it to me!', 'Opening a welcoming cafe where everyone smiles sounds wonderful!', 'Oops, I mixed up a spice pinch—let us try again with flair!'],
      ja: ['はは〜今日はどこへ出かけようか？お姉さんに任せてね！', 'みんなが笑顔になれるカフェを開けたら最高だね〜', 'えへへ、レシピを少しうろ覚えだったかも、もう一回いこう！'],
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
      'zh-TW': ['我剛算過中央市場的價差，今天進貨毛利率最高。', '魔力迴路已校準完畢，隨時可以下地下城。', '安靜地喝杯熱茶，也是高效恢復體力的最佳策略。'],
      en: ['I calculated the market spread—today is optimal for restocking.', 'Mana circuits are calibrated and ready for the dungeon.', 'Quiet tea breaks remain the highest-efficiency fatigue recovery.'],
      ja: ['中央市場の価格差を計算しました。今日は仕入れに最適です。', '魔力回路の調整完了。いつでもダンジョンへ突入できます。', '静かなお茶休憩は疲労回復の最適解です。'],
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
      'zh-TW': ['喂，發什麼呆啊？快出門去地下城大鬧一場吧！', '哼，區區開店記帳才難不倒我，看我把招牌擦亮！', '別累倒了啊，本小姐可不想一個人扛戰利品回去。'],
      en: ['Hey, stop daydreaming—let us go wreck some dungeon waves!', 'Running a shop? Easy. Watch me turn this place into a legend.', 'Do not pass out from fatigue—I am not carrying all the loot solo!'],
      ja: ['ちょっと、ぼーっとしないで！さっさとダンジョン暴れに行くよ！', '店舗経営くらい余裕だって。最高の看板店にしてみせるよ！', '疲労で倒れないでよね、戦利品ひとりで運ぶの面倒なんだから。'],
    },
  },
];

export interface TownDef {
  id: TownId;
  bg: string;
  specialty: MaterialId;
  desc: Record<Locale, string>;
}

export const TOWNS: TownDef[] = [
  {
    id: 'elven',
    bg: './assets/backgrounds/elven.webp',
    specialty: 'berries',
    desc: {
      'zh-TW': '翠綠古樹與星光瀑布環繞的精靈都城，月光漿果與魔力泉源豐沛。',
      en: 'Emerald canopy capital blessed with starlight falls and abundant moon berries.',
      ja: '翡翠の古樹と星光の滝に包まれた林都。月光ベリーと魔力が豊か。',
    },
  },
  {
    id: 'dwarven',
    bg: './assets/backgrounds/dwarven.webp',
    specialty: 'coffee',
    desc: {
      'zh-TW': '熾熱熔爐與齒輪大道交織的鍛造名都，烘焙星光咖啡與神兵鍛造聞名。',
      en: 'Volcanic forge metropolis famous for roasted star coffee and masterwork blades.',
      ja: '溶岩炉と歯車大通りが輝く鍛冶都。深煎り星光コーヒーと名剣の産地。',
    },
  },
  {
    id: 'beastkin',
    bg: './assets/backgrounds/beastkin.webp',
    specialty: 'spices',
    desc: {
      'zh-TW': '海風拂面的繁華商港，異域香料、鮮乳市集與熱鬧祭典終年不歇。',
      en: 'Sunlit trade harbor bustling with exotic spices, fresh dairy, and lively festivals.',
      ja: '潮風が心地よい交易港。異国スパイスと賑やかな市場が年中活気に満ちる。',
    },
  },
];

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

export const HOUSE_TIERS: { tier: number; cost: number; maxStaminaBonus: number; name: Record<Locale, string> }[] = [
  { tier: 1, cost: 0, maxStaminaBonus: 0, name: { 'zh-TW': '星光閣樓雅房', en: 'Starlight Attic', ja: '星光の屋根裏部屋' } },
  { tier: 2, cost: 260, maxStaminaBonus: 20, name: { 'zh-TW': '晨露花窗套房', en: 'Sunlit Studio', ja: '朝露の花窓アトリエ' } },
  { tier: 3, cost: 580, maxStaminaBonus: 45, name: { 'zh-TW': '紫羅蘭庭園別墅', en: 'Violet Garden Villa', ja: '紫羅蘭の庭園ヴィラ' } },
  { tier: 4, cost: 1100, maxStaminaBonus: 80, name: { 'zh-TW': '星界萬神殿宅邸', en: 'Pantheon Grand Manor', ja: '星界万神殿マナーハウス' } },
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

export interface EquipItemDef {
  id: string;
  cost: number;
  atkBonus: number;
  defBonus: number;
  isPotion?: boolean;
  name: Record<Locale, string>;
}

export const EQUIP_ITEMS: EquipItemDef[] = [
  { id: 'hp_potion', cost: 35, atkBonus: 0, defBonus: 0, isPotion: true, name: { 'zh-TW': '星露回復藥水', en: 'Starlight HP Potion', ja: '星露HPポーション' } },
  { id: 'star_blade', cost: 160, atkBonus: 14, defBonus: 2, name: { 'zh-TW': '秘銀星紋短劍', en: 'Mithril Star Blade', ja: 'ミスリル星紋剣' } },
  { id: 'astral_staff', cost: 240, atkBonus: 22, defBonus: 4, name: { 'zh-TW': '雙子星辰魔杖', en: 'Twin-Star Astral Staff', ja: '双子星辰の杖' } },
  { id: 'violet_cloak', cost: 210, atkBonus: 4, defBonus: 16, name: { 'zh-TW': '紫羅蘭守護披風', en: 'Violet Aegis Cloak', ja: '紫羅蘭の守護マント' } },
  { id: 'pantheon_relic', cost: 480, atkBonus: 36, defBonus: 22, name: { 'zh-TW': '萬神殿光輝聖徽', en: 'Pantheon Radiant Relic', ja: '万神殿の輝聖徽' } },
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
    hint: { 'zh-TW': '在 2.5D 地下城擊敗全部 3 波魔物並凱旋回城', en: 'Clear all 3 waves in the 2.5D Dungeon', ja: '2.5Dダンジョンの全3ウェーブを制覇する' },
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

export function createInitialSave(playerName: string, apostle: ApostleId, town: TownId): SaveState {
  return {
    version: 2,
    playerName: playerName.trim() || 'Traveler',
    apostle,
    town,
    classId: 'unassigned',
    day: 1,
    timeOfDay: 'morning',
    location: 'home',
    houseTier: 1,
    stats: {
      stamina: 100,
      maxStamina: 100,
      magic: 24,
      charm: 22,
      fame: 10,
      mood: 82,
      fatigue: 5,
      gold: 260,
      atk: 18,
      def: 8,
      level: 1,
      exp: 0,
    },
    materials: { flour: 2, coffee: 2, berries: 1, milk: 2, spices: 1 },
    potions: 2,
    ownedItems: [],
    party: [],
    shop: {
      opened: false,
      type: 'cafe',
      level: 1,
      staffCount: 0,
      recipesUnlocked: ['star_latte', 'moon_parfait'],
      dailyRevenue: 0,
    },
    unlockedCgs: [],
    dungeonsCleared: 0,
    jobsCompleted: 0,
    strollsCompleted: 0,
    wildernessExplored: 0,
    mainQuestIndex: 0,
    acceptedSideQuests: [],
    claimedSideQuests: [],
    updatedAt: Date.now(),
  };
}
