import { ApostleId, Locale } from '../types';
import { APOSTLES } from './gameData';

export type DialogueContext =
  | 'home'
  | 'town_map'
  | 'guild'
  | 'jobs'
  | 'shop'
  | 'market'
  | 'equip'
  | 'outskirts';

const CONTEXT_LINES: Record<Exclude<DialogueContext, 'home'>, Record<Locale, string[]>> = {
  town_map: {
    'zh-TW': [
      '今天的微風好舒服～我們先去哪一棟建築逛逛呢？',
      '城鎮裡到處都飄著剛出爐麵包的香味，好想順便買點心喔！',
      '想去公會接支線委託，還是先去看看原物料市場的行情呢？',
    ],
    en: [
      'The breeze feels lovely today—which landmark shall we visit first?',
      'I can smell freshly baked pastries drifting across the plaza!',
      'Shall we pick up a Guild commission or check the market prices?',
    ],
    ja: [
      '今日の風は気持ちいいね〜まずはどの建物へ寄ってみようか？',
      '街中から焼きたてパンのいい匂いが漂ってきてお腹が鳴りそう！',
      'ギルドでサブ依頼を受ける？それとも市場の相場を見てみる？',
    ],
  },
  guild: {
    'zh-TW': [
      '冒險者公會果然充滿熱血氣息！隨時都能免費切換職業喔。',
      '先在支線委託佈告欄接幾個順路的委託，獎勵就會一起進帳啦！',
      '找一位可靠的公會隊友並肩作戰，進地下城就更有把握囉！',
    ],
    en: [
      'The Adventurers Guild is buzzing with energy! Remember you can switch classes freely.',
      'Grab a few commissions from the Side Quest board before heading out!',
      'Recruiting a reliable Guild ally makes dungeon waves way smoother.',
    ],
    ja: [
      '冒険者ギルドは活気にあふれてるね！いつでも無料で転職できるよ。',
      '出かける前にサブ依頼掲示板でクエストを受けておくとお得だよ！',
      '頼れるギルド仲間を勧誘すれば、ダンジョン攻略も心強いね！',
    ],
  },
  jobs: {
    'zh-TW': [
      '打工佈告欄今天有好多高薪短工，我們一起衝一波大成功吧！',
      '努力打工存下開業資金，離夢想中的星光店鋪又更近一步囉！',
      '別忘了注意疲勞值喔，累了就回自宅泡杯紅茶好好休息！',
    ],
    en: [
      'Plenty of well-paying shifts on the Job Board today—let us aim for Great Success!',
      'Every shift brings us closer to opening and expanding our dream shop!',
      'Keep an eye on fatigue—we can always head home for tea whenever you need.',
    ],
    ja: [
      '今日のバイト掲示板は高報酬がいっぱい！大成功を狙っていこう！',
      'コツコツ資金を貯めて、夢のマイショップをどんどん大きくしようね！',
      '疲労度には気をつけて、疲れたら自宅でお茶休憩しようね。',
    ],
  },
  shop: {
    'zh-TW': [
      '這間店鋪充滿了我們的回憶～今天要親自營業還是研發新菜單呢？',
      '雇用幾位店員的話，每天清晨都會自動為我們帶來穩定的放置收入喔！',
      '用中央市場買來的新鮮食材現做招牌料理，客人一定會超開心！',
    ],
    en: [
      'Our cozy shop smells amazing—ready to run a shift or craft a signature recipe?',
      'Hiring staff earns passive gold every morning even while we explore!',
      'Fresh ingredients from the Central Market turn into top-selling treats here.',
    ],
    ja: [
      '自分だけのお店ってやっぱり素敵だね〜今日は営業する？それともレシピ製作？',
      '店員さんを雇っておくと、毎朝自動で放置売上が入ってくるよ！',
      '中央市場の新鮮素材で看板メニューを作れば、お客さんも大喜び間違いなし！',
    ],
  },
  market: {
    'zh-TW': [
      '中央原物料市場好熱鬧！這座城鎮的特產食材還有專屬優惠價喔！',
      '多囤一點麵粉、星光咖啡豆跟鮮乳，回去店鋪就能大顯身手啦！',
      '貨比三家不吃虧，挑選最飽滿新鮮的月光漿果吧！',
    ],
    en: [
      'The Central Market is lively today—our home town’s specialty ingredient is discounted!',
      'Stock up on flour, coffee beans, and fresh milk for signature shop recipes.',
      'Look at those glowing moon berries—they are peak ripeness!',
    ],
    ja: [
      '中央マーケットは賑やかだね！この街の特産素材は割引価格で買えるよ！',
      '小麦粉や星光コーヒー豆を仕入れて、お店で看板メニューを作ろう！',
      'つやつやの月光ベリー発見！これなら絶対に美味しく仕上がるね！',
    ],
  },
  equip: {
    'zh-TW': [
      '哇～這把秘銀星紋短劍閃閃發亮！裝備起來戰力立刻暴漲！',
      '進地下城前記得多帶幾瓶星露回復藥水，關鍵時刻按 R 就能救命喔！',
      '攻守兼備才是真正的星界冒險者，披風跟武器都挑一件吧！',
    ],
    en: [
      'Whoa, look at the shimmer on that Mithril Star Blade! Instant combat boost!',
      'Stock up on Starlight HP Potions before entering the dungeon—press R anytime!',
      'A balanced blade and Violet Aegis Cloak will keep us safe in boss waves.',
    ],
    ja: [
      'わぁ、ミスリル星紋剣がキラキラ輝いてる！装備すれば一気に強くなれるね！',
      'ダンジョンへ行く前に星露HPポーションを補充しておこう、Rキーで即回復だよ！',
      '武器だけじゃなく守護マントも揃えれば、ボス戦も安心だね！',
    ],
  },
  outskirts: {
    'zh-TW': [
      '城門外的古老遺跡傳來陣陣魔力波動…準備好挑戰 2.5D 地下城了嗎？',
      '先在郊野探索熱身一下、採點稀有漿果跟香料也很不錯喔！',
      '只要我們並肩作戰，暗影回廊的三波魔物絕對難不倒我們的！',
    ],
    en: [
      'Arcane energy pulses from the ruins beyond the gate… ready for the 2.5D Dungeon?',
      'A quick wilderness scout is a great warm-up for rare berries and fame!',
      'Side by side with our party, all 3 waves of the Shadow Cloister won’t stand a chance!',
    ],
    ja: [
      '城門外の古代遺跡から強い魔力を感じる…2.5Dダンジョンへ挑む準備はできた？',
      'まずは郊外の野外探索でウォーミングアップして希少素材を集めるのもアリだね！',
      'みんなで力を合わせれば、影の回廊の全3ウェーブだってきっと制覇できるよ！',
    ],
  },
};

export function getDialogueLines(apostle: ApostleId, context: DialogueContext, locale: Locale): string[] {
  if (context === 'home') {
    const def = APOSTLES.find((a) => a.id === apostle) || APOSTLES[0];
    return def.chatLines[locale];
  }
  return CONTEXT_LINES[context][locale];
}
