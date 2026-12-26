import React from 'react';
import {
  Coffee,
  Compass,
  Droplets,
  Feather,
  Flame,
  FlaskConical,
  Gem,
  Globe,
  Milk,
  Shield,
  Sparkles,
  Sword,
  Wand2,
  Wheat,
} from 'lucide-react';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

interface ItemVisualMeta {
  bg: string;
  border: string;
  color: string;
  rarity: ItemRarity;
  renderIcon: (size: number) => React.ReactNode;
}

const ITEM_VISUALS: Record<string, ItemVisualMeta> = {
  // Potions & Maps
  hp_potion: {
    bg: 'rgba(244, 63, 94, 0.18)',
    border: '#fb7185',
    color: '#fda4af',
    rarity: 'common',
    renderIcon: (s) => <FlaskConical size={s} />,
  },
  country_map: {
    bg: 'rgba(56, 189, 248, 0.18)',
    border: '#38bdf8',
    color: '#bae6fd',
    rarity: 'rare',
    renderIcon: (s) => <Compass size={s} />,
  },
  world_map: {
    bg: 'rgba(251, 191, 36, 0.22)',
    border: '#fbbf24',
    color: '#fef08a',
    rarity: 'legendary',
    renderIcon: (s) => <Globe size={s} />,
  },
  // Equipment
  star_blade: {
    bg: 'rgba(96, 165, 250, 0.18)',
    border: '#60a5fa',
    color: '#bfdbfe',
    rarity: 'rare',
    renderIcon: (s) => <Sword size={s} />,
  },
  astral_staff: {
    bg: 'rgba(167, 139, 250, 0.22)',
    border: '#a78bfa',
    color: '#ddd6fe',
    rarity: 'epic',
    renderIcon: (s) => <Wand2 size={s} />,
  },
  dragon_lance: {
    bg: 'rgba(251, 191, 36, 0.24)',
    border: '#f59e0b',
    color: '#fde68a',
    rarity: 'legendary',
    renderIcon: (s) => <Flame size={s} />,
  },
  violet_cloak: {
    bg: 'rgba(139, 92, 246, 0.2)',
    border: '#8b5cf6',
    color: '#c4b5fd',
    rarity: 'rare',
    renderIcon: (s) => <Shield size={s} />,
  },
  mythril_robe: {
    bg: 'rgba(56, 189, 248, 0.22)',
    border: '#38bdf8',
    color: '#e0f2fe',
    rarity: 'epic',
    renderIcon: (s) => <Shield size={s} />,
  },
  pantheon_relic: {
    bg: 'rgba(251, 191, 36, 0.25)',
    border: '#fbbf24',
    color: '#fef3c7',
    rarity: 'legendary',
    renderIcon: (s) => <Sparkles size={s} />,
  },
  // Ingredients
  flour: {
    bg: 'rgba(245, 158, 11, 0.14)',
    border: '#d97706',
    color: '#fde68a',
    rarity: 'common',
    renderIcon: (s) => <Wheat size={s} />,
  },
  coffee: {
    bg: 'rgba(180, 83, 9, 0.2)',
    border: '#b45309',
    color: '#fed7aa',
    rarity: 'common',
    renderIcon: (s) => <Coffee size={s} />,
  },
  berries: {
    bg: 'rgba(236, 72, 153, 0.18)',
    border: '#ec4899',
    color: '#fbcfe8',
    rarity: 'common',
    renderIcon: (s) => <Sparkles size={s} />,
  },
  milk: {
    bg: 'rgba(226, 232, 240, 0.16)',
    border: '#cbd5e1',
    color: '#f8fafc',
    rarity: 'common',
    renderIcon: (s) => <Milk size={s} />,
  },
  spices: {
    bg: 'rgba(249, 115, 22, 0.2)',
    border: '#f97316',
    color: '#ffedd5',
    rarity: 'rare',
    renderIcon: (s) => <Flame size={s} />,
  },
  // Monster Drops
  slime_gel: {
    bg: 'rgba(52, 211, 153, 0.18)',
    border: '#34d399',
    color: '#a7f3d0',
    rarity: 'common',
    renderIcon: (s) => <Droplets size={s} />,
  },
  shadow_core: {
    bg: 'rgba(139, 92, 246, 0.22)',
    border: '#8b5cf6',
    color: '#ddd6fe',
    rarity: 'rare',
    renderIcon: (s) => <Gem size={s} />,
  },
  golem_shard: {
    bg: 'rgba(249, 115, 22, 0.22)',
    border: '#fb923c',
    color: '#fed7aa',
    rarity: 'rare',
    renderIcon: (s) => <Gem size={s} />,
  },
  wyvern_scale: {
    bg: 'rgba(56, 189, 248, 0.22)',
    border: '#38bdf8',
    color: '#bae6fd',
    rarity: 'epic',
    renderIcon: (s) => <Shield size={s} />,
  },
  astral_feather: {
    bg: 'rgba(244, 63, 94, 0.24)',
    border: '#fb7185',
    color: '#fecdd3',
    rarity: 'legendary',
    renderIcon: (s) => <Feather size={s} />,
  },
};

export const ItemIcon: React.FC<{ id: string; size?: number }> = ({ id, size = 22 }) => {
  const meta = ITEM_VISUALS[id] || ITEM_VISUALS.hp_potion;
  return (
    <span
      className={`rpg-item-icon rarity-${meta.rarity}`}
      style={{
        background: meta.bg,
        borderColor: meta.border,
        color: meta.color,
      }}
      aria-hidden="true"
    >
      {meta.renderIcon(size)}
    </span>
  );
};
